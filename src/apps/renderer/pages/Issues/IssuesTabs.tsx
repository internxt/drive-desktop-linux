import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useTranslationContext } from '../../context/LocalContext';
import { Section } from './Section';

function TabPill({
  value,
  name,
  active,
  setAsActive,
}: {
  value: Section;
  name: string;
  active: boolean;
  setAsActive: () => void;
}) {
  return (
    <li
      id={`tab-${value}`}
      onClick={setAsActive}
      className={`relative flex cursor-pointer items-center px-4 transition-colors duration-200 ease-out ${
        active ? 'text-gray-100' : 'text-gray-60'
      }`}>
      {name}
    </li>
  );
}

export function IssuesTabs({ active, onChangeTab }: { active: Section; onChangeTab: (section: Section) => void }) {
  const { translate, language } = useTranslationContext();
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const tab = document.querySelector<HTMLElement>(`#tab-${active}`);
    if (tab) setIndicator({ left: tab.offsetLeft, width: tab.offsetWidth });
  }, [language, active]);

  const tabs: { value: Section; name: string }[] = [
    { value: 'virtualDrive', name: translate('issues.tabs.sync') },
    { value: 'app', name: translate('issues.tabs.general') },
    { value: 'backups', name: translate('issues.tabs.backups') },
    { value: 'vpn', name: translate('issues.tabs.vpn') },
  ];

  return (
    <div className="non-draggable flex h-10 items-stretch rounded-xl bg-gray-5 p-1">
      <div className="relative flex items-stretch">
        <motion.div
          animate={indicator}
          transition={{ ease: 'easeOut', duration: 0.2 }}
          className="absolute h-full rounded-lg bg-surface shadow dark:bg-gray-20"
        />

        {tabs.map((tab) => (
          <TabPill
            key={tab.value}
            {...tab}
            active={active === tab.value}
            setAsActive={() => {
              onChangeTab(tab.value);
            }}
          />
        ))}
      </div>
    </div>
  );
}
