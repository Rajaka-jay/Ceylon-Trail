import type { MouseEvent, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';

export default function DestinationStoryLink({ id, children }: { id: number; children: ReactNode }) {
  const navigate = useNavigate();
  const to = `/destinations/${id}`;

  function transition(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
      !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches ||
      event.currentTarget.closest('[data-playing="false"]')) return;
    const image = event.currentTarget.parentElement?.querySelector('img');
    if (!image || !image.complete || !image.naturalWidth) return;
    event.preventDefault();

    const href = location.href;
    void import('../pages/DestinationDetails').then(() => {
      if (!image.isConnected || location.href !== href) return;
      image.style.viewTransitionName = 'destination-landscape';
      const animation = document.startViewTransition(() => {
        flushSync(() => navigate(to, { state: { cinematicPhoto: true } }));
      });
      const cleanup = () => { image.style.viewTransitionName = ''; };
      void animation.finished.then(cleanup, cleanup);
    }, () => { if (location.href === href) navigate(to); });
  }

  return <Link to={to} onClick={transition}>{children}</Link>;
}
