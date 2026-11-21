export interface TagGroup {
  group: string;
  tags: string[];
}

export const CAMBODIAN_TAG_GROUPS: TagGroup[] = [
  {
    group: 'Provinces & Cities',
    tags: [
      'phnom-penh',
      'siem-reap',
      'battambang',
      'kampot',
      'sihanoukville',
      'kandal',
      'kampong-cham',
      'takeo',
      'preah-vihear',
      'koh-kong',
    ],
  },
  {
    group: 'Economics & Trade',
    tags: [
      'gdp',
      'inflation',
      'trade-balance',
      'garments',
      'bakong',
      'riel',
      'foreign-investment',
      'banking',
    ],
  },
  {
    group: 'Agriculture & Nature',
    tags: [
      'paddy-rice',
      'rubber',
      'cassava',
      'tonle-sap',
      'mekong',
      'forestry',
      'fisheries',
      'rainfall',
    ],
  },
  {
    group: 'Society & Demographics',
    tags: [
      'census-2019',
      'health-equity',
      'education-index',
      'labor-force',
      'migration',
      'poverty-rate',
      'youth',
    ],
  },
];

export const POPULAR_SYSTEM_TAGS: string[] = [
  'phnom-penh',
  'census-2019',
  'paddy-rice',
  'siem-reap',
  'gdp',
  'bakong',
  'tonle-sap',
  'garments',
  'education-index',
  'kampot',
  'foreign-investment',
  'inflation',
];
