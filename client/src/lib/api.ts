import { useMutation, useQueryClient } from "@tanstack/react-query";

const BASE = "";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    credentials: "include",
    ...options,
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

export const api = {
  analyzeUrl: (url: string) =>
    request("/api/analyze", { method: "POST", body: JSON.stringify({ url }) }),
  getReport: (id: number) => request(`/api/reports/${id}`),
  listReports: () => request("/api/reports"),
  deleteReport: (id: number) => request(`/api/reports/${id}`, { method: "DELETE" }),
  shareReport: (id: number) => request(`/api/reports/${id}/share`, { method: "POST" }),
  getSharedReport: (token: string) => request(`/api/reports/shared/${token}`),
  getDashboardStats: () => request("/api/stats/dashboard"),
};

export function useAnalyzeUrl() {
  const queryClient = useQueryClient();
  return useMutation(
    ({ data }: { data: { url: string } }) => api.analyzeUrl(data.url),
    {
      onSuccess: (report) => {
        queryClient.invalidateQueries(["reports"]);
        return report;
      },
    }
  );
}
