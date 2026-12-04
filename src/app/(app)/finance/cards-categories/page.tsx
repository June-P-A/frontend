import { redirect } from "next/navigation";

/** Cards were removed; categories have their own page now. Kept so old links still work. */
export default function CardsCategoriesPage() {
  redirect("/finance/categories");
}
