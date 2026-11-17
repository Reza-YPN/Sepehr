import { useEffect, useState } from 'react';
import { PoliceManHome } from './components/PoliceManHome';
import { PoliceManLogin } from './components/PoliceManLogin';
import { SepehrHub } from './components/SepehrHub';
import { SepehrWizard } from './components/SepehrWizard';
import { SepehrCaseDef, SepehrTrackedCase } from './types/sepehr';

type AppScreen = 'home' | 'login' | 'sepehr' | 'wizard';

const STORAGE_KEY = 'sepehr_tracked_cases_v2';

const INITIAL_SAMPLE_CASES: SepehrTrackedCase[] = [
  {
    id: 'sample-active-1',
    trackingCode: 'SPR-۱۴۰۵-۳۹۱۲۰۴',
    caseTypeCode: 'CR-03',
    relatedCaseCodes: ['CR-28'],
    relatedCaseTitles: ['خسارت و تخریب اموال'],
    title: 'لوازم و داخل خودرو (ضبط و باتری)',
    station: 'کلانتری ۱۰۷ فلسطین',
    status: 'active',
    stageLabel: 'در انتظار بازدید و صدور گواهی بیمه',
    createdAt: '۱۴۰۵/۰۸/۲۳',
    source: 'app',
    note: 'پلاک خودرو ثبت و از راهور استعلام شد. هم‌زمان خسارت شکستن شیشه هم در پرونده لحاظ شده است.',
    beneficiary: {
      isSelf: true,
      fullName: 'محمدرضا یزدان پناه نامقی',
      nationalId: '0081234567',
      birthDate: '۱۳۷۴/۰۵/۱۲',
      verified: true,
    },
    filledDetails: [
      {
        section: 'زمان و مکان وقوع',
        items: [
          { label: 'کلانتری رسیدگی‌کننده', value: 'کلانتری ۱۰۷ فلسطین' },
          { label: 'نوع محل', value: 'خیابان و کوچه' },
        ],
      },
      {
        section: 'مشخصات لوازم و داخل خودرو',
        items: [
          { label: 'پلاک خودرو', value: 'پلاک خودرو: ۸۴ م ۱۶۳ | ایران ۴۰' },
          { label: 'اقلام سرقت‌شده', value: 'ضبط و سیستم صوتی، باتری' },
        ],
      },
    ],
  },
  {
    id: 'sample-closed-1',
    trackingCode: 'SPR-۱۴۰۵-۱۰۴۸۱۲',
    caseTypeCode: 'SV-01',
    title: 'گم شدن یک پلاک خودرو',
    station: 'دفتر پلیس+۱۰ و کلانتری ۱۱۸ ستارخان',
    status: 'closed',
    stageLabel: 'مختومه · گواهی مفقودی پلاک صادر شد',
    createdAt: '۱۴۰۵/۰۷/۱۵',
    source: 'manual',
    note: 'کد پرونده حضوری کلانتری ثبت و گواهی تعویض پلاک دریافت شد.',
    filledDetails: [
      {
        section: 'اطلاعات پرونده',
        items: [
          { label: 'کد پیگیری', value: 'SPR-۱۴۰۵-۱۰۴۸۱۲' },
          { label: 'نتیجه', value: 'صدور گواهی مفقودی تک‌پلاک' },
        ],
      },
    ],
  },
];

export default function App() {
  // Login screen is hidden by default per requirement; starts on Police-e Man Home
  const [screen, setScreen] = useState<AppScreen>('home');
  const [wizardCase, setWizardCase] = useState<SepehrCaseDef | null>(null);
  const [wizardForOther, setWizardForOther] = useState<boolean>(false);
  const [wizardResumeDraft, setWizardResumeDraft] = useState<boolean>(false);
  const [hubDefaultTab, setHubDefaultTab] = useState<'services' | 'cases' | 'social'>('services');
  const [cases, setCases] = useState<SepehrTrackedCase[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage read error
    }
    return INITIAL_SAMPLE_CASES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
    } catch {
      // ignore storage write error
    }
  }, [cases]);

  const handleAddCase = (newCase: SepehrTrackedCase) => {
    setCases((prev) => [newCase, ...prev]);
  };

  const handleToggleStatus = (id: string) => {
    setCases((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: item.status === 'active' ? 'closed' : 'active',
              stageLabel:
                item.status === 'active'
                  ? 'مختومه · رسیدگی به پایان رسیده'
                  : 'بازگشایی‌شده · در دست پیگیری کلانتری',
            }
          : item
      )
    );
  };

  return (
    <div dir="rtl" className="min-h-screen w-full bg-[#F5F7FA]">
      {screen === 'login' && (
        <PoliceManLogin
          onLogin={() => setScreen('home')}
          onCancel={() => setScreen('home')}
        />
      )}

      {screen === 'home' && (
        <PoliceManHome
          onOpenSepehr={() => {
            setHubDefaultTab('services');
            setScreen('sepehr');
          }}
          onOpenLogin={() => setScreen('login')}
        />
      )}

      {screen === 'sepehr' && (
        <SepehrHub
          key={hubDefaultTab}
          initialTab={hubDefaultTab}
          onBackToHome={() => setScreen('home')}
          onStartWizard={(caseDef, options) => {
            setWizardCase(caseDef);
            setWizardForOther(Boolean(options?.forOther));
            setWizardResumeDraft(Boolean(options?.resumeDraft));
            setScreen('wizard');
          }}
          cases={cases}
          onAddManualCase={handleAddCase}
          onToggleCaseStatus={handleToggleStatus}
        />
      )}

      {screen === 'wizard' && wizardCase && (
        <SepehrWizard
          initialCase={wizardCase}
          initialForOther={wizardForOther}
          resumeDraft={wizardResumeDraft}
          onExit={() => {
            setWizardCase(null);
            setWizardResumeDraft(false);
            setHubDefaultTab('services');
            setScreen('sepehr');
          }}
          onGoToCases={() => {
            setWizardCase(null);
            setHubDefaultTab('cases');
            setScreen('sepehr');
          }}
          onCaseSubmitted={handleAddCase}
        />
      )}
    </div>
  );
}
