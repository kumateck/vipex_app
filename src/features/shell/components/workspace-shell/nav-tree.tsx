import { memo } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import {
  containsPath,
  firstNavigableUrl,
  nodeChildren,
  type NavTreeNode,
} from '../../utils/nav-tree';

const ROW =
  'flex w-full min-w-0 items-center gap-2 rounded-md py-1.5 pr-2 text-left transition-colors';
const INDENT_REM = 0.75;

function NavEntry({
  node,
  depth,
  pathname,
}: {
  node: NavTreeNode;
  depth: number;
  pathname: string;
}) {
  const navigate = useNavigate();
  const children = nodeChildren(node);
  const isCurrent = Boolean(node.url) && node.url === pathname;
  const paddingLeft = `${0.625 + depth * INDENT_REM}rem`;
  const icon =
    depth === 0 && node.icon ? (
      <Icon name={node.icon} className="size-4 shrink-0 opacity-80" />
    ) : null;

  if (!children.length) {
    if (!node.url) return null;
    return (
      <Link
        to={node.url}
        aria-current={isCurrent ? 'page' : undefined}
        style={{ paddingLeft }}
        className={cn(
          ROW,
          'text-muted-foreground hover:bg-hover hover:text-foreground',
          isCurrent && 'bg-selected text-foreground font-medium',
        )}
      >
        {icon}
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{node.title}</span>
      </Link>
    );
  }

  const fallbackUrl = firstNavigableUrl(node);
  return (
    <Collapsible defaultOpen={containsPath(node, pathname)}>
      <CollapsibleTrigger asChild>
        <button
          type="button"
          style={{ paddingLeft }}
          onClick={() => {
            if (fallbackUrl && pathname !== fallbackUrl) navigate(fallbackUrl);
          }}
          className={cn(
            ROW,
            'group/trigger text-foreground hover:bg-hover font-medium',
            isCurrent && 'bg-selected',
          )}
        >
          {icon}
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{node.title}</span>
          <ChevronRight className="text-muted-foreground size-3.5 shrink-0 transition-transform group-data-[state=open]/trigger:rotate-90" />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-0.5 pt-0.5">
        {children.map((child) => (
          <NavEntry key={child.title} node={child} depth={depth + 1} pathname={pathname} />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** Compact navigation tree for the workspace panel. Sections holding the current page start open. */
export const NavTree = memo(function NavTree({ items }: { items: NavTreeNode[] }) {
  const { pathname } = useLocation();
  return (
    <nav className="text-ui space-y-0.5" aria-label="Module pages">
      {items.map((item) => (
        <NavEntry key={item.title} node={item} depth={0} pathname={pathname} />
      ))}
    </nav>
  );
});
