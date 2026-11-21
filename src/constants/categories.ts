import { DatasetCategory } from '@/types';

export interface CategoryMetadata {
  id: DatasetCategory;
  name: string;
  description: string;
  color: string;
  bgColor: string;
  iconName: string;
}

export const CATEGORIES: CategoryMetadata[] = [
  {
    id: 'agriculture',
    name: 'Agriculture',
    description: 'Paddy rice, rubber, fisheries, crops, and rural land use.',
    color: '#16A34A',
    bgColor: '#DCFCE7',
    iconName: 'Wheat',
  },
  {
    id: 'economics',
    name: 'Economics',
    description: 'GDP, inflation, foreign direct investment, and trade figures.',
    color: '#2563EB',
    bgColor: '#DBEAFE',
    iconName: 'TrendingUp',
  },
  {
    id: 'education',
    name: 'Education',
    description: 'School enrollment, literacy rates, and higher education statistics.',
    color: '#9333EA',
    bgColor: '#F3E8FF',
    iconName: 'GraduationCap',
  },
  {
    id: 'health',
    name: 'Health',
    description: 'Public health metrics, hospital capacities, and disease prevalence.',
    color: '#DC2626',
    bgColor: '#FEE2E2',
    iconName: 'HeartPulse',
  },
  {
    id: 'tourism',
    name: 'Tourism',
    description: 'Angkor Wat arrivals, hospitality revenue, and airport statistics.',
    color: '#D97706',
    bgColor: '#FEF3C7',
    iconName: 'Palmtree',
  },
  {
    id: 'population',
    name: 'Population',
    description: 'Census demographics, household sizes, and urbanization rates.',
    color: '#0D9488',
    bgColor: '#CCFBF1',
    iconName: 'Users',
  },
  {
    id: 'infrastructure',
    name: 'Infrastructure',
    description: 'Expressways, ports, bridges, telecommunication towers, and utilities.',
    color: '#4B5563',
    bgColor: '#F3F4F6',
    iconName: 'Building2',
  },
  {
    id: 'technology',
    name: 'Technology',
    description: 'Fintech, digital payment transactions (Bakong), and internet penetration.',
    color: '#0284C7',
    bgColor: '#E0F2FE',
    iconName: 'Cpu',
  },
  {
    id: 'business',
    name: 'Business',
    description: 'SME registrations, tax revenues, chamber of commerce indices.',
    color: '#4F46E5',
    bgColor: '#EEF2FF',
    iconName: 'Briefcase',
  },
  {
    id: 'energy',
    name: 'Energy',
    description: 'Hydropower generation, solar farms, grid consumption, and fuel imports.',
    color: '#CA8A04',
    bgColor: '#FEF9C3',
    iconName: 'Zap',
  },
  {
    id: 'environment',
    name: 'Environment',
    description: 'Forest coverage, Mekong river levels, rainfall, and protected zones.',
    color: '#059669',
    bgColor: '#D1FAE5',
    iconName: 'Trees',
  },
  {
    id: 'labor',
    name: 'Labor',
    description: 'Garment sector employment, minimum wages, and workforce demographics.',
    color: '#EA580C',
    bgColor: '#FFEDD5',
    iconName: 'HardHat',
  },
  {
    id: 'governance',
    name: 'Governance',
    description: 'Public budgets, commune council indices, and civil registries.',
    color: '#6366F1',
    bgColor: '#E0E7FF',
    iconName: 'Landmark',
  },
];

export const CATEGORY_MAP = CATEGORIES.reduce((acc, cat) => {
  acc[cat.id] = cat;
  return acc;
}, {} as Record<DatasetCategory, CategoryMetadata>);
