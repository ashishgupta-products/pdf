import React from 'react';
import { routeToPath } from '../utils/router';
import type { ActiveRoute } from '../types/jellykit';

interface RouteLinkProps extends Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: ActiveRoute;
  onNavigate: () => void;
}

/**
 * Semantic internal anchor link that preserves native <a href> crawlability,
 * middle-click, and open-in-new-tab while keeping left-clicks instant in the SPA.
 */
export const RouteLink: React.FC<RouteLinkProps> = ({
  to,
  onNavigate,
  onClick,
  children,
  ...rest
}) => {
  const href = routeToPath(to);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    e.preventDefault();
    onNavigate();
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
};
