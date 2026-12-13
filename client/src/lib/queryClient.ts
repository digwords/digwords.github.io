import { QueryClient } from "@tanstack/react-query";
import type { Term } from "@shared/schema";

// Все термины лежат в одном статическом файле terms.json рядом с сайтом.
export async function fetchTerms(): Promise<Term[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}terms.json`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`Не удалось загрузить словарь: ${res.status}`);
  return res.json();
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: fetchTerms,
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: 1,
    },
    mutations: {
      retry: false,
    },
  },
});
