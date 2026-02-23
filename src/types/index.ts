import type {
  Listing,
  Category,
  CategoryGroup,
  UserProfile,
  AccessGrant,
  AuditLog,
  ListingStatus,
  UserRole,
  AuditAction,
} from "@prisma/client";

export type {
  Listing,
  Category,
  CategoryGroup,
  UserProfile,
  AccessGrant,
  AuditLog,
  ListingStatus,
  UserRole,
  AuditAction,
};

export type ListingWithCategory = Listing & {
  category: Category & {
    group: CategoryGroup;
  };
};

export type AccessGrantWithUsers = AccessGrant & {
  grantedTo: UserProfile;
  grantedBy: UserProfile;
};

export type UserWithGrant = UserProfile & {
  accessGrants: AccessGrant[];
};

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DirectorySearchParams {
  query?: string;
  categoryId?: string;
  city?: string;
  state?: string;
  page?: number;
}
