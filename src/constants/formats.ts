import { FileFormat } from '@/types';

export interface FormatMetadata {
  extension: FileFormat;
  label: string;
  badgeColor: string;
  badgeBg: string;
  mimeType: string;
}

export const SUPPORTED_FORMATS: FormatMetadata[] = [
  {
    extension: 'csv',
    label: 'CSV',
    badgeColor: '#16A34A',
    badgeBg: '#DCFCE7',
    mimeType: 'text/csv',
  },
  {
    extension: 'json',
    label: 'JSON',
    badgeColor: '#D97706',
    badgeBg: '#FEF3C7',
    mimeType: 'application/json',
  },
  {
    extension: 'xlsx',
    label: 'XLSX',
    badgeColor: '#2563EB',
    badgeBg: '#DBEAFE',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  },
  {
    extension: 'parquet',
    label: 'PARQUET',
    badgeColor: '#9333EA',
    badgeBg: '#F3E8FF',
    mimeType: 'application/octet-stream',
  },
  {
    extension: 'zip',
    label: 'ZIP',
    badgeColor: '#4B5563',
    badgeBg: '#F3F4F6',
    mimeType: 'application/zip',
  },
  {
    extension: 'txt',
    label: 'TXT',
    badgeColor: '#0D9488',
    badgeBg: '#CCFBF1',
    mimeType: 'text/plain',
  },
];

export const FORMAT_MAP = SUPPORTED_FORMATS.reduce((acc, fmt) => {
  acc[fmt.extension] = fmt;
  return acc;
}, {} as Record<FileFormat, FormatMetadata>);
