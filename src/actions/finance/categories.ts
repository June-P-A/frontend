"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type { ActionResult, Category, CategoryCreate, CategoryUpdate } from "@/lib/finance";

const path = (id: string) => `/categories/${encodeURIComponent(id)}`;

export async function listCategories(): Promise<ActionResult<Category[]>> {
  return toResult(() => backendFetch<Category[]>("/categories"));
}

export async function createCategory(data: CategoryCreate): Promise<ActionResult<Category>> {
  return toResult(() => backendFetch<Category>("/categories", { method: "POST", body: data }));
}

export async function updateCategory(id: string, data: CategoryUpdate): Promise<ActionResult<Category>> {
  return toResult(() => backendFetch<Category>(path(id), { method: "PATCH", body: data }));
}
