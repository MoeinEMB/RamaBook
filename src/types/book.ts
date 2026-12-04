export type BookCondition = 'نو' | 'در حد نو' | 'خط‌خورده';

export type CoverTone = 'navy' | 'teal' | 'slate' | 'terracotta' | 'olive' | 'burgundy';

export type ListingType = 'sale' | 'request';

export interface Major {
  id: string;
  name: string;
}

export interface BookListing {
  id: string;
  title: string;
  author: string;
  courseName: string;
  major: string;
  majorId?: string;
  condition: BookCondition;
  price: number | null;
  isFreeOrExchange: boolean;
  coverImage: string | null;
  coverTone?: CoverTone;
  edition?: string;
  publisher?: string;
  description: string;
  postedAt: string;
}

export interface BookRequest {
  id: string;
  title: string;
  major: string;
  majorId?: string;
  courseOrProfessor: string;
  postedAt: string;
  notes?: string;
}

export interface GetListingsParams {
  type?: ListingType;
  majorId?: string;
  search?: string;
  signal?: AbortSignal;
}

export interface ReportResult {
  ok: boolean;
  listingId?: string;
  reason?: string;
  reportedAt?: string;
}

export type ActiveTab = 'books' | 'requests';
