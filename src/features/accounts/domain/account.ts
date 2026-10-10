export type AccountCategory =
  | 'Choose Category'
  | 'Banking'
  | 'Email'
  | 'Goverment'
  | 'Investment'
  | 'Payment'
  | 'Social'
  | 'Shopping'
  | 'Telecom'
  | 'Work'
  | 'Personal'
  | 'Other';

export type Account = {
  id: string;
  ownerUid: string;
  name: string;
  userId: string;
  password: string;
  category: AccountCategory;
};
