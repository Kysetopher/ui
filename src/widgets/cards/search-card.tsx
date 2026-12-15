"use client";

import { ScrollableCard, type ScrollableCardProps } from "./scrollable-card";
import { SearchField } from "../../primitives/form/search-field";

export type SearchCardProps = Omit<ScrollableCardProps, "actions"> & {
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
};

/** A ScrollableCard with the library search field in its header: for filterable lists. */
export function SearchCard({ search, onSearchChange, searchPlaceholder, ...props }: SearchCardProps) {
  return <ScrollableCard {...props} actions={<SearchField className="w-1/2" value={search} onChange={onSearchChange} placeholder={searchPlaceholder} />} />;
}
