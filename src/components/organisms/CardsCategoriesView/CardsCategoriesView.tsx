"use client";

import { CreditCardIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, PowerIcon, TagsIcon } from "lucide-react";
import { useState } from "react";

import { Amount } from "@/components/atoms";
import { CategoryItem, DebitCardItem, EmptyState, QueryErrorBanner, SectionHeader } from "@/components/molecules";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import {
  useCards,
  useCategories,
  useCategoryTotals,
  useMoneySources,
  useUpdateCard,
  useUpdateCategory,
} from "@/hooks/finance";
import {
  activeCardsBySource,
  byId,
  type Card as DebitCard,
  type Category,
  type CategoryTotal,
  type CategoryType,
  type MoneySource,
} from "@/lib/finance";
import { CardFormDialog } from "../CardFormDialog";
import { CategoryEditDialog, CategoryForm } from "../CategoryForm";

export type CardsCategoriesData = {
  monthStart: string;
  sources: MoneySource[];
  cards: DebitCard[];
  categories: Category[];
  expenseTotals: CategoryTotal[];
  incomeTotals: CategoryTotal[];
};

export function CardsCategoriesView({ initial }: { initial: CardsCategoriesData }) {
  const [cardDialog, setCardDialog] = useState<{ card?: DebitCard } | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryType, setCategoryType] = useState<CategoryType>("expense");

  const sources = useMoneySources(initial.sources);
  const cards = useCards(initial.cards);
  const categories = useCategories(initial.categories);
  const expenseTotals = useCategoryTotals({ category_type: "expense", date_from: initial.monthStart }, initial.expenseTotals);
  const incomeTotals = useCategoryTotals({ category_type: "income", date_from: initial.monthStart }, initial.incomeTotals);
  const updateCard = useUpdateCard();
  const updateCategory = useUpdateCategory();


  const sourceList = sources.data ?? [];
  const cardList = cards.data ?? [];
  const categoryList = categories.data ?? [];
  const sourcesById = byId(sourceList);
  const sourceName = (id: string) => sourcesById.get(id)?.name ?? "Unknown source";
  const totals = new Map(
    [...(expenseTotals.data ?? []), ...(incomeTotals.data ?? [])].map((total) => [total.category_id, total]),
  );
  const visibleCategories = categoryList.filter((category) => category.category_type === categoryType);
  const cardsBySource = activeCardsBySource(cardList);
  const sourcesWithCards = sourceList.filter((source) => cardsBySource.has(source.id));

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Cards & Categories"
        description="Debit cards linked to your money sources, and the categories used to group transactions."
        action={
          <>
            <Badge variant="outline" className="gap-1.5 py-1">
              <CreditCardIcon /> {cardList.filter((card) => card.is_active).length} active cards
            </Badge>
            <Badge variant="outline" className="gap-1.5 py-1">
              <TagsIcon /> {categoryList.filter((category) => category.is_active).length} active categories
            </Badge>
          </>
        }
      />

      <QueryErrorBanner queries={[sources, cards, categories, expenseTotals, incomeTotals]} />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
        <section className="flex flex-col gap-4">
          <SectionHeader
            title="Debit cards"
            description="Cards spend from their linked source and have no balance of their own."
            action={
              <Button size="sm" variant="outline" onClick={() => setCardDialog({})}>
                <PlusIcon data-icon="inline-start" /> Link card
              </Button>
            }
          />
          {cardList.length === 0 ? (
            <EmptyState icon={CreditCardIcon} title="No cards linked" description="Link a debit card to a bank or e-wallet source." />
          ) : (
            <div className="flex flex-col gap-3">
              {cardList.map((card) => (
                <DebitCardItem
                  key={card.id}
                  card={card}
                  sourceName={sourceName(card.source_id)}
                  action={
                    <div className="flex items-center gap-1">
                      <Button size="icon-sm" variant="ghost" aria-label={`Edit ${card.card_name}`} onClick={() => setCardDialog({ card })}>
                        <PencilIcon />
                      </Button>
                      <Switch
                        aria-label={card.is_active ? `Deactivate ${card.card_name}` : `Activate ${card.card_name}`}
                        checked={card.is_active}
                        disabled={updateCard.isPending && updateCard.variables?.id === card.id}
                        onCheckedChange={(checked) => updateCard.mutate({ id: card.id, data: { is_active: checked } })}
                      />
                    </div>
                  }
                />
              ))}
            </div>
          )}

          {sourcesWithCards.length > 0 && (
            <Card className="gap-2 py-4">
              <CardHeader className="px-4">
                <CardTitle className="text-xs">Sources with active cards</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 px-2 text-xs">
                {sourcesWithCards.map((source) => (
                  <div key={source.id} className="flex items-center justify-between gap-2 rounded-md p-2 hover:bg-muted/50">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{source.name}</p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        {(cardsBySource.get(source.id) ?? [])
                          .map((card) => (card.last_four_digits ? `•••• ${card.last_four_digits}` : card.card_name))
                          .join(", ")}
                      </p>
                    </div>
                    <Amount value={source.current_balance} className="font-semibold" />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <SectionHeader
            title="Categories"
            description="Income and expense categories. Totals show completed transactions this month."
          />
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
            <EmptyState icon={TagsIcon} title={`No ${categoryType} categories`} description="Add one with the form below." />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
          <Card className="gap-3 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold">
              <PlusIcon className="size-4" aria-hidden /> Add category
            </h3>
            <CategoryForm />
          </Card>
        </section>
      </div>

      <CardFormDialog
        open={cardDialog !== null}
        onOpenChange={(open) => !open && setCardDialog(null)}
        card={cardDialog?.card}
      />
      <CategoryEditDialog category={editingCategory} onOpenChange={(open) => !open && setEditingCategory(null)} />
    </div>
  );
}
