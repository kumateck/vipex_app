# MariaDB 10.5 to 10.11 Upgrade (chipsoftgh)

**Status:** planned 2026-12-05, not applied. Nothing below has run on the server until the run log
records it.

## Goal

MariaDB 10.5.29 on chipsoftgh (164.90.142.68) is past end of life (June 2025) and gets no security
fixes. 10.11 is the LTS release still supported on Ubuntu 20.04 (community support until February
2028). The upgrade is in place: the same data folder, the same accounts and passwords, the same
port and socket.

Ubuntu 20.04 itself left standard support in May 2025. Moving the server to a supported Ubuntu
release (or Ubuntu Pro ESM) is a separate project; this upgrade does not depend on it.

## What is affected

- **app.vipexparcel.com** (`vipex_latest.service`, `/var/www/complete_vipex`, port 8895) connects
  as `sekhani` to `vipex_live`. It is down for the whole window.
- Any other app the pre-check lists under "connected now" or "units naming MariaDB".
- MariaDB listens on `127.0.0.1` only; nothing outside the server connects to it.
- The main vipexparcel.com platform runs on Postgres and is not affected.

Plan a 30-minute window at a quiet hour. The upgrade itself takes a few minutes; the rest is the
backup and the checks.

## Changes between 10.5 and 10.11 that matter here

| Change                                                                                                                                                                                                                                   | Handling                                                                                                           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 10.10 turns `explicit_defaults_for_timestamp` on: `TIMESTAMP` columns no longer get automatic defaults                                                                                                                                   | Kept off with `/etc/mysql/mariadb.conf.d/60-keep-10.5-defaults.cnf`, written before the upgrade                    |
| 10.6 removed several InnoDB options (`innodb_buffer_pool_instances`, `innodb_page_cleaners`, `innodb_undo_logs`, `innodb_log_files_in_group`, `innodb_thread_concurrency`, and others); an unknown option stops the server from starting | The pre-check lists the server options in use and flags these names; remove any flagged line before the upgrade    |
| 10.6 makes `OFFSET` a reserved word                                                                                                                                                                                                      | Only breaks SQL that uses `offset` unquoted as a column or table name; check the app on sign-in and its main lists |
| 10.8 changed the InnoDB redo log format                                                                                                                                                                                                  | No way back to 10.5 on the same data folder: rollback is the dump or the droplet snapshot                          |

## Procedure

### 1. Pre-check (read-only, any time before the window)

```bash
sudo bash -c '
echo "== version"; mariadb --version
echo "== 10.11 repository for focal"; curl -s -o /dev/null -w "%{http_code}\n" https://dlm.mariadb.com/repo/mariadb-server/10.11/repo/ubuntu/dists/focal/Release
echo "== databases (MB)"; mysql -N -e "SELECT table_schema, ROUND(SUM(data_length+index_length)/1048576) FROM information_schema.tables GROUP BY table_schema"
echo "== engines in use"; mysql -N -e "SELECT engine, COUNT(*) FROM information_schema.tables WHERE table_schema NOT IN (\"mysql\",\"information_schema\",\"performance_schema\",\"sys\") GROUP BY engine"
echo "== connected now"; mysql -N -e "SELECT user, db, COUNT(*) FROM information_schema.processlist WHERE user <> \"system user\" GROUP BY user, db"
echo "== units naming MariaDB"; grep -lsiE "mysql|mariadb|3306|DB_USER" /etc/systemd/system/*.service
echo "== server options"; my_print_defaults --mysqld
echo "== removed in 10.6 (must be empty)"; my_print_defaults --mysqld | grep -E "innodb_(buffer_pool_instances|page_cleaners|undo_logs|log_files_in_group|thread_concurrency|commit_concurrency|concurrency_tickets|replication_delay|log_optimize_ddl|scrub|background_scrub|file_format|large_prefix|checksums|locks_unsafe)" || echo none
echo "== disk"; df -h / | tail -1; du -sh /var/lib/mysql'
```

Expected: the repository check prints `200`; "removed in 10.6" prints `none`; free disk space is at
least twice the size of `/var/lib/mysql`. Record which apps connect, so each is stopped in step 3
and checked in step 6.

### 2. Before the window

1. Take a **DigitalOcean droplet snapshot** (Droplet, Snapshots, Take live snapshot). This is the
   only full rollback once 10.11 has written to the data folder.
2. Write the setting that keeps the 10.5 timestamp behaviour (10.5 already understands it, so it
   changes nothing today):

```bash
printf '[mysqld]\n# Keep the 10.5 TIMESTAMP defaults after the 10.11 upgrade (10.10 turned this on).\nexplicit_defaults_for_timestamp = OFF\n' | sudo tee /etc/mysql/mariadb.conf.d/60-keep-10.5-defaults.cnf && sudo systemctl restart mariadb && sudo mysql -N -e "SELECT @@explicit_defaults_for_timestamp"
```

It should print `0`. The restart drops open connections for a second; the apps reconnect.

### 3. Window: stop the apps and take a dump

Stop every app from the pre-check (`vipex_latest` at least), then dump everything:

```bash
sudo systemctl stop vipex_latest && sudo bash -c '
set -eo pipefail
mkdir -p /root/archive; f=/root/archive/mariadb-10.5-all-$(date +%F-%H%M).sql.gz
mariadb-dump --all-databases --single-transaction --routines --events --triggers | gzip > "$f"
tar czf /root/archive/mysql-etc-$(date +%F).tgz -C /etc mysql
ls -lh "$f"; zcat "$f" | tail -1'
```

The last line must read `-- Dump completed on ...`. If it does not, stop and start the apps again.

### 4. Window: add the 10.11 repository and preview

```bash
sudo bash -c '
set -e
install -d /etc/apt/keyrings
curl -fsSL https://mariadb.org/mariadb_release_signing_key.pgp -o /etc/apt/keyrings/mariadb-keyring.pgp
fp=$(gpg --show-keys --with-colons /etc/apt/keyrings/mariadb-keyring.pgp | awk -F: "/^fpr/{print \$10; exit}")
echo "key fingerprint $fp"
[ "$fp" = 177F4010FE56CA3336300305F1656F24C74CD1D8 ] || { rm -f /etc/apt/keyrings/mariadb-keyring.pgp; echo "STOP: unexpected key; nothing added."; exit 1; }
echo "deb [arch=amd64 signed-by=/etc/apt/keyrings/mariadb-keyring.pgp] https://dlm.mariadb.com/repo/mariadb-server/10.11/repo/ubuntu focal main" > /etc/apt/sources.list.d/mariadb-10.11.list
apt-get update -qq
apt-cache policy mariadb-server | head -3
apt-get -s install mariadb-server mariadb-client | grep -E "^(Inst|Remv)"'
```

The fingerprint is MariaDB's published release key; compare it with mariadb.org's download page
if in doubt. The preview should show `Inst` lines for `mariadb-server`, `mariadb-client` and their
libraries at `1:10.11.*` and no `Remv` line for anything outside MariaDB. If something else would
be removed, stop: delete the new list file and start the apps again.

### 5. Window: upgrade

```bash
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -o Dpkg::Options::=--force-confold mariadb-server mariadb-client && sudo mariadb-upgrade && sudo bash -c 'mariadb --version; systemctl is-active mariadb; mysql -N -e "SELECT @@version, @@explicit_defaults_for_timestamp, @@bind_address"'
```

`--force-confold` keeps the existing configuration files. Expected: `10.11.*`, `active`, `0`,
`127.0.0.1`. If `mariadb-upgrade` reports the tables are already upgraded, the package did it on
start; that is fine.

If the server does not start, read `journalctl -u mariadb -n 30`. An "unknown variable" line names
an option removed in 10.6+: comment it out in `/etc/mysql/` and start it again.

### 6. Window: start the apps and check

```bash
sudo systemctl start vipex_latest && sleep 3 && systemctl is-active vipex_latest && curl -s -o /dev/null -w "login %{http_code}\n" -H "Content-Type: application/json" -d '{"email":"nobody@example.com","password":"x"}' http://127.0.0.1:8895/api/v1/users/login && sudo journalctl -u vipex_latest --since "-2 min" --no-pager | grep -iE "error|denied" | tail -5
```

The login check uses a dummy email and must not return 500 (401 or 400 is correct). Then sign in
on https://app.vipexparcel.com/signin, open the parcel lists and create a test record.

## Rollback

- **Before step 5:** nothing has changed on disk except the new list file and key. Delete
  `/etc/apt/sources.list.d/mariadb-10.11.list` and `/etc/apt/keyrings/mariadb-keyring.pgp`, run
  `apt-get update`, start the apps.
- **After step 5:** 10.11 cannot be downgraded in place. Either restore the droplet snapshot
  (fastest, but loses anything written after it was taken, including other services' data), or
  reinstall 10.5 from `archive.mariadb.org` into an empty `/var/lib/mysql` and load the step 3
  dump with `zcat <dump> | mysql`.

## Test scenarios

- `mariadb --version` reports 10.11; `systemctl is-enabled mariadb` is `enabled`; it starts after a
  reboot.
- MariaDB still listens on `127.0.0.1:3306` only (`ss -ltnp | grep 3306`).
- `sudo mysql` works without a password (`unix_socket`); `sekhani` connects with its password.
- app.vipexparcel.com: sign-in, parcel list, create and edit a record; no 500 in its journal.
- `@@explicit_defaults_for_timestamp` is `0`.
- `apt-get update` is clean with the new source.

## Run log

| Date | Step | Result |
| ---- | ---- | ------ |
