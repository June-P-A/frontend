"use client";

import type { UseQueryResult } from "@tanstack/react-query";

import { errorMessage } from "@/lib/finance";
import { ErrorState } from "../ErrorState";

type QueryErrorBannerProps = {
  queries: readonly UseQueryResult<unknown>[];
  title?: string;
};

/** Shows the first failed query's safe message, with one button that retries every query. */
export function QueryErrorBanner({ queries, title }: QueryErrorBannerProps) {
  const failed = queries.find((query) => query.isError);
  if (!failed) return null;
  return (
    <ErrorState
      title={title}
      message={errorMessage(failed.error)}
      retrying={queries.some((query) => query.isFetching)}
      onRetry={() => queries.forEach((query) => void query.refetch())}
    />
  );
}
