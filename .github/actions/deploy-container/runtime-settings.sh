# Sourced by the deployment action. All supported flags and variable names are fixed here.
DOCKER_RESOURCE_ARGS='--stop-timeout 30'

if [[ -n $RUNTIME_SETTINGS ]]; then
  jq -e 'type == "object" and all(.[]; type == "string" or type == "number")' \
    <<< "$RUNTIME_SETTINGS" >/dev/null
  while IFS=$'\t' read -r key value; do
    case "$key" in
      APP_CPU_LIMIT) flag=--cpus; pattern='^[0-9]+([.][0-9]+)?$' ;;
      APP_CPU_SHARES) flag=--cpu-shares; pattern='^[0-9]+$' ;;
      APP_MEMORY_LIMIT) flag=--memory; pattern='^[0-9]+[bkmgBKMG]?$' ;;
      APP_MEMORY_RESERVATION) flag=--memory-reservation; pattern='^[0-9]+[bkmgBKMG]?$' ;;
      APP_PIDS_LIMIT) flag=--pids-limit; pattern='^[0-9]+$' ;;
      DB_POOL_MAX|DB_HEAVY_POOL_MAX|DB_HEAVY_STATEMENT_TIMEOUT_MS|DB_CONNECT_TIMEOUT_SECONDS|DB_IDLE_TIMEOUT_SECONDS|DB_MAX_LIFETIME_SECONDS|DB_STATEMENT_TIMEOUT_MS|DB_LOCK_TIMEOUT_MS|DB_IDLE_TRANSACTION_TIMEOUT_MS|APP_PUBLIC_SELF_SERVICE_MAX_IN_FLIGHT|APP_REPORT_MAX_IN_FLIGHT|APP_OTHER_MAX_IN_FLIGHT|APP_PERFORMANCE_SAMPLE_SECONDS|SELF_SERVICE_CLEANUP_INTERVAL_SECONDS|SELF_SERVICE_CLEANUP_BATCH_SIZE)
        flag=env; pattern='^[0-9]+$' ;;
      DB_APPLICATION_NAME) flag=env; pattern='^[A-Za-z0-9_.-]{1,63}$' ;;
      PARCEL_SEARCH_TRIGRAM) flag=env; pattern='^[01]$' ;;
      *) printf 'Unsupported VIPEX runtime setting.\n' >&2; exit 2 ;;
    esac
    if ! [[ $value =~ $pattern ]]; then
      printf 'Invalid value for %s.\n' "$key" >&2
      exit 2
    fi
    if [[ $flag == env ]]; then
      add_optional_env "$key" "$value"
    else
      DOCKER_RESOURCE_ARGS+=" $flag $value"
    fi
  done < <(jq -r 'to_entries[] | [.key, (.value | tostring)] | @tsv' <<< "$RUNTIME_SETTINGS")
fi
