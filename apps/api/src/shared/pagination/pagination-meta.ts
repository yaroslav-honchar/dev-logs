import type { PaginationMeta as PaginationMetaContract } from "@packages/contract";

interface PaginationMetaInput {
  page: number;
  perPage: number;
  itemCount: number;
}

// The paging figures of one list answer, worked out once from the page asked for and the total.
export class PaginationMeta implements PaginationMetaContract {
  readonly page: number;
  readonly perPage: number;
  readonly itemCount: number;
  readonly pageCount: number;
  readonly hasPreviousPage: boolean;
  readonly hasNextPage: boolean;

  constructor({ page, perPage, itemCount }: PaginationMetaInput) {
    this.page = page;
    this.perPage = perPage;
    this.itemCount = itemCount;
    this.pageCount = Math.ceil(itemCount / perPage);
    this.hasPreviousPage = page > 1;
    this.hasNextPage = page < this.pageCount;
  }
}
