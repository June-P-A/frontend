"use client";

import { MoreHorizontalIcon, PencilIcon, PlusIcon, PowerIcon, TagsIcon } from "lucide-react";
import { useState } from "react";

import { CategoryItem, EmptyState, QueryErrorBanner, SectionHeader } from "@/components/molecules";
import {
  Badge,
  Button,
  Card,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { useCategories, useCategoryTotals, useUpdateCategory } from "@/hooks/finance";
import type { Category, CategoryTotal, CategoryType } from "@/lib/finance";
import { CategoryEditDialog, CategoryForm } from "../CategoryForm";

export type CategoriesData = {
  monthStart: string;
  categories: Category[];
  expenseTotals: CategoryTotal[];
  incomeTotals: CategoryTotal[];
};

export function CategoriesView({ initial }: Readonly<{ initial: CategoriesData }>) {
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryType, setCategoryType] = useState<CategoryType>("expense");

  const categories = useCategories(initial.categories);
  const expenseTotals = useCategoryTotals({ category_type: "expense", date_from: initial.monthStart }, initial.expenseTotals);
  const incomeTotals = useCategoryTotals({ category_type: "income", date_from: initial.monthStart }, initial.incomeTotals);
  const updateCategory = useUpdateCategory();

  const categoryList = categories.data ?? [];
  const totals = new Map(
    [...(expenseTotals.data ?? []), ...(incomeTotals.data ?? [])].map((total) => [total.category_id, total]),
  );
  const visibleCategories = categoryList.filter((category) => category.category_type === categoryType);

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Categories"
        description="Income and expense categories used to group transactions. Totals show completed transactions this month."
        action={
          <Badge variant="outline" className="gap-1.5 py-1">
            <TagsIcon /> {categoryList.filter((category) => category.is_active).length} active categories
          </Badge>
        }
      />

      <QueryErrorBanner queries={[categories, expenseTotals, incomeTotals]} />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <section className="flex flex-col gap-4">
          <Tabs value={categoryType} onValueChange={(value) => setCategoryType(value as CategoryType)}>
            <TabsList>
              {(["expense", "income"] as const).map((type) => (
                <TabsTrigger key={type} value={type} className="text-xs">
                  {type === "expense" ? "Expense" : "Income"}
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {categoryList.filter((category) => category.category_type === type).length}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {visibleCategories.length === 0 ? (
            <EmptyState icon={TagsIcon} title={`No ${categoryType} categories`} description="Add one with the form." />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {visibleCategories.map((category) => (
                <CategoryItem
                  key={category.id}
                  category={category}
                  total={totals.get(category.id)}
                  action={
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon-xs" variant="ghost" aria-label={`Actions for ${category.name}`}>
                          <MoreHorizontalIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditingCategory(category)}>
                          <PencilIcon /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            updateCategory.mutate({ id: category.id, data: { is_active: !category.is_active } })
                          }
                        >
                          <PowerIcon /> {category.is_active ? "Deactivate" : "Activate"}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  }
                />
              ))}
            </div>
          )}
        </section>

        <Card className="gap-3 p-4">
          <h2 className="flex items-center gap-1.5 text-xs font-semibold">
            <PlusIcon className="size-4" aria-hidden /> Add category
          </h2>
          <CategoryForm />
        </Card>
      </div>

      <CategoryEditDialog category={editingCategory} onOpenChange={(open) => !open && setEditingCategory(null)} />
    </div>
  );
}
