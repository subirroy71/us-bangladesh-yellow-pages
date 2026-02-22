"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";

interface CategoryOption {
  id: string;
  name: string;
  groupName: string;
}

interface Props {
  currentQuery: string;
  currentCategoryId: string;
  currentCity: string;
  currentState: string;
  categories: CategoryOption[];
  cities: string[];
  states: string[];
}

export function DirectorySearch({
  currentQuery,
  currentCategoryId,
  currentCity,
  currentState,
  categories,
  cities,
  states,
}: Props) {
  const router = useRouter();
  const [query, setQuery] = useState(currentQuery);
  const [categoryId, setCategoryId] = useState(currentCategoryId);
  const [city, setCity] = useState(currentCity);
  const [state, setState] = useState(currentState);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (query) params.set("query", query);
    if (categoryId) params.set("categoryId", categoryId);
    if (city) params.set("city", city);
    if (state) params.set("state", state);
    router.push(`/directory?${params.toString()}`);
  };

  const handleClear = () => {
    setQuery("");
    setCategoryId("");
    setCity("");
    setState("");
    router.push("/directory");
  };

  // Group categories
  const grouped = categories.reduce(
    (acc, cat) => {
      if (!acc[cat.groupName]) acc[cat.groupName] = [];
      acc[cat.groupName].push(cat);
      return acc;
    },
    {} as Record<string, CategoryOption[]>
  );

  return (
    <div className="bg-white border rounded-lg p-4 mb-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search businesses..."
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
        </div>

        <div>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">All Categories</option>
            {Object.entries(grouped).map(([groupName, cats]) => (
              <optgroup key={groupName} label={groupName}>
                {cats.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">All States</option>
            {states.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-2 mt-3">
        <Button
          onClick={handleSearch}
          className="bg-amber-600 hover:bg-amber-700"
        >
          <Search className="w-4 h-4 mr-2" />
          Search
        </Button>
        {(currentQuery || currentCategoryId || currentCity || currentState) && (
          <Button variant="outline" onClick={handleClear}>
            Clear Filters
          </Button>
        )}
      </div>
    </div>
  );
}
