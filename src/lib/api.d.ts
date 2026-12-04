import type {
  BookListing,
  BookRequest,
  GetListingsParams,
  Major,
  ReportResult,
} from '../types/book';

export function buildListingsUrl(params?: Omit<GetListingsParams, 'signal'>): string;
export function normalizeMajors(payload: unknown): Major[];
export function getMajors(options?: { signal?: AbortSignal }): Promise<Major[]>;
export function getListings(
  params?: GetListingsParams & { type: 'sale' }
): Promise<BookListing[]>;
export function getListings(
  params?: GetListingsParams & { type: 'request' }
): Promise<BookRequest[]>;
export function getListings(
  params?: GetListingsParams
): Promise<Array<BookListing | BookRequest>>;
export function reportListing(listingId: string, reason: string): Promise<ReportResult>;
