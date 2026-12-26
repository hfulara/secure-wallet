export type AccountCategory = string;

export const DEFAULT_ACCOUNT_CATEGORIES: AccountCategory[] = [
  'Banking',
  'Email',
  'Social Media',
  'Shopping',
  'Government',  
  'Work',
  'Entertainment',
  'Cloud',
  'Internet',
  'Travel',
  'Insurance',
  'Cards',
  'Developer',
  'Licenses',
  'Personal',
  'Investment',
];

export function normalizeAccountCategory(category: AccountCategory): string {
  return category === 'Goverment' ? 'Government' : category;
}

export type Account = {
  id: string;
  ownerUid: string;
  name: string;
  userId: string;
  password: string;
  category: AccountCategory;
};
