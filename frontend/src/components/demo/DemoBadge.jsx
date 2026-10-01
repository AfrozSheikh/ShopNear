import React from 'react';
import { DEMO_NOTICE, isDemoItem } from '../../demo/demoNotice';

/** "Sample" pill for cards; renders nothing for real listings. */
export const DemoBadge = ({ item, className = 'absolute bottom-2 right-2' }) => {
  if (!isDemoItem(item)) return null;
  return (
    <span
      className={`${className} z-10 bg-amber-400 text-amber-950 text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm`}
      title={DEMO_NOTICE.title}
    >
      {DEMO_NOTICE.badge}
    </span>
  );
};

/** Notice strip for the top of a demo shop / product / service page. */
export const DemoNoticeBanner = ({ item }) => {
  if (!isDemoItem(item)) return null;
  return (
    <div className="bg-amber-50 border-b border-amber-200" role="note">
      <div className="container-custom py-3 flex items-start gap-3">
        <span className="mt-0.5 flex-shrink-0 bg-amber-400 text-amber-950 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full">
          {DEMO_NOTICE.badge}
        </span>
        <p className="text-sm text-amber-900 leading-relaxed">
          <strong>{DEMO_NOTICE.title}.</strong> {DEMO_NOTICE.message} {DEMO_NOTICE.signOff}
        </p>
      </div>
    </div>
  );
};

export default DemoBadge;
