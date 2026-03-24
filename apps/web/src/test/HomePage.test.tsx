import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { HomepagePayload, TimeWindow } from "@career-trends/core";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { HomePage } from "../pages/HomePage";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });

  return { promise, resolve, reject };
}

const homepagePayloads: Record<TimeWindow, HomepagePayload> = {
  "30d": {
    timeWindow: "30d",
    updatedAt: "2026-03-19T12:10:00.000Z",
    gainers: [
      {
        careerFamilyId: "ai-engineer",
        careerFamilyName: "AI Engineer",
        trendChangePct: 42.4,
        trendIndex: 42.4,
        dedupedJobCount: 128,
        salaryChangePct: 8.4,
        sampleSize: 24,
        confidence: "high",
      },
      {
        careerFamilyId: "data-engineer",
        careerFamilyName: "Data Engineer",
        trendChangePct: 31.1,
        trendIndex: 31.1,
        dedupedJobCount: 108,
        salaryChangePct: 4.1,
        sampleSize: 22,
        confidence: "high",
      },
      {
        careerFamilyId: "platform-engineer",
        careerFamilyName: "Platform Engineer",
        trendChangePct: 18.4,
        trendIndex: 18.4,
        dedupedJobCount: 90,
        salaryChangePct: 2.3,
        sampleSize: 16,
        confidence: "medium",
      },
      {
        careerFamilyId: "qa-engineer",
        careerFamilyName: "QA Engineer",
        trendChangePct: 14.2,
        trendIndex: 14.2,
        dedupedJobCount: 76,
        salaryChangePct: 1.2,
        sampleSize: 12,
        confidence: "medium",
      },
      {
        careerFamilyId: "support-engineer",
        careerFamilyName: "Support Engineer",
        trendChangePct: 9.5,
        trendIndex: 9.5,
        dedupedJobCount: 60,
        salaryChangePct: 0.7,
        sampleSize: 11,
        confidence: "medium",
      },
    ],
    losers: [
      {
        careerFamilyId: "product-manager",
        careerFamilyName: "Product Manager",
        trendChangePct: -25.4,
        trendIndex: -25.4,
        dedupedJobCount: 70,
        salaryChangePct: -3.4,
        sampleSize: 13,
        confidence: "medium",
      },
      {
        careerFamilyId: "content-strategist",
        careerFamilyName: "Content Strategist",
        trendChangePct: -19.8,
        trendIndex: -19.8,
        dedupedJobCount: 42,
        salaryChangePct: -1.8,
        sampleSize: 10,
        confidence: "medium",
      },
      {
        careerFamilyId: "sales-ops",
        careerFamilyName: "Sales Operations",
        trendChangePct: -16.4,
        trendIndex: -16.4,
        dedupedJobCount: 38,
        salaryChangePct: -0.9,
        sampleSize: 9,
        confidence: "medium",
      },
      {
        careerFamilyId: "recruiter",
        careerFamilyName: "Recruiter",
        trendChangePct: -12.3,
        trendIndex: -12.3,
        dedupedJobCount: 34,
        salaryChangePct: -2.1,
        sampleSize: 8,
        confidence: "low",
      },
      {
        careerFamilyId: "office-manager",
        careerFamilyName: "Office Manager",
        trendChangePct: -9.4,
        trendIndex: -9.4,
        dedupedJobCount: 28,
        salaryChangePct: -0.6,
        sampleSize: 7,
        confidence: "low",
      },
    ],
    cards: [
      {
        careerFamilyId: "ai-engineer",
        careerFamilyName: "AI Engineer",
        trendChangePct: 42.4,
        trendIndex: 42.4,
        dedupedJobCount: 128,
        salaryChangePct: 8.4,
        sampleSize: 24,
        confidence: "high",
      },
      {
        careerFamilyId: "backend-engineer",
        careerFamilyName: "Backend Engineer",
        trendChangePct: 4.5,
        trendIndex: 4.5,
        dedupedJobCount: 94,
        salaryChangePct: 1.8,
        sampleSize: 18,
        confidence: "low",
      },
      {
        careerFamilyId: "frontend-engineer",
        careerFamilyName: "Frontend Engineer",
        trendChangePct: -8.2,
        trendIndex: -8.2,
        dedupedJobCount: 88,
        salaryChangePct: -0.8,
        sampleSize: 17,
        confidence: "medium",
      },
      {
        careerFamilyId: "security-engineer",
        careerFamilyName: "Security Engineer",
        trendChangePct: 12.1,
        trendIndex: 12.1,
        dedupedJobCount: 63,
        salaryChangePct: 2.9,
        sampleSize: 14,
        confidence: "high",
      },
    ],
  },
  "7d": {
    timeWindow: "7d",
    updatedAt: "2026-03-19T12:10:00.000Z",
    gainers: [
      {
        careerFamilyId: "product-manager",
        careerFamilyName: "Product Manager",
        trendChangePct: 88,
        trendIndex: 88,
        dedupedJobCount: 1,
        salaryChangePct: -7.22,
        sampleSize: 1,
        confidence: "low",
      },
      {
        careerFamilyId: "customer-success",
        careerFamilyName: "Customer Success",
        trendChangePct: 92.9,
        trendIndex: 92.9,
        dedupedJobCount: 1,
        salaryChangePct: 9.09,
        sampleSize: 1,
        confidence: "low",
      },
      {
        careerFamilyId: "qa-engineer",
        careerFamilyName: "QA Engineer",
        trendChangePct: 59.9,
        trendIndex: 59.9,
        dedupedJobCount: 1,
        salaryChangePct: 0,
        sampleSize: 1,
        confidence: "low",
      },
      {
        careerFamilyId: "design-systems",
        careerFamilyName: "Design Systems",
        trendChangePct: 12,
        trendIndex: 12,
        dedupedJobCount: 6,
        salaryChangePct: 0.9,
        sampleSize: 4,
        confidence: "medium",
      },
      {
        careerFamilyId: "support-engineer",
        careerFamilyName: "Support Engineer",
        trendChangePct: 7.2,
        trendIndex: 7.2,
        dedupedJobCount: 4,
        salaryChangePct: 0.2,
        sampleSize: 3,
        confidence: "medium",
      },
    ],
    losers: [
      {
        careerFamilyId: "frontend-engineer",
        careerFamilyName: "Frontend Engineer",
        trendChangePct: -24.33,
        trendIndex: -24.33,
        dedupedJobCount: 1,
        salaryChangePct: -3.76,
        sampleSize: 1,
        confidence: "low",
      },
      {
        careerFamilyId: "sales-ops",
        careerFamilyName: "Sales Operations",
        trendChangePct: -16,
        trendIndex: -16,
        dedupedJobCount: 3,
        salaryChangePct: -1.1,
        sampleSize: 2,
        confidence: "medium",
      },
      {
        careerFamilyId: "recruiter",
        careerFamilyName: "Recruiter",
        trendChangePct: -12,
        trendIndex: -12,
        dedupedJobCount: 2,
        salaryChangePct: -0.5,
        sampleSize: 2,
        confidence: "low",
      },
      {
        careerFamilyId: "office-manager",
        careerFamilyName: "Office Manager",
        trendChangePct: -9,
        trendIndex: -9,
        dedupedJobCount: 2,
        salaryChangePct: -0.6,
        sampleSize: 2,
        confidence: "low",
      },
      {
        careerFamilyId: "hr",
        careerFamilyName: "Human Resources",
        trendChangePct: -5,
        trendIndex: -5,
        dedupedJobCount: 2,
        salaryChangePct: -0.1,
        sampleSize: 2,
        confidence: "medium",
      },
    ],
    cards: [
      {
        careerFamilyId: "backend-engineer",
        careerFamilyName: "Backend Engineer",
        trendChangePct: 11.2,
        trendIndex: 11.2,
        dedupedJobCount: 11,
        salaryChangePct: 4.8,
        sampleSize: 6,
        confidence: "low",
      },
      {
        careerFamilyId: "frontend-engineer",
        careerFamilyName: "Frontend Engineer",
        trendChangePct: -24.33,
        trendIndex: -24.33,
        dedupedJobCount: 1,
        salaryChangePct: -3.76,
        sampleSize: 1,
        confidence: "low",
      },
      {
        careerFamilyId: "product-manager",
        careerFamilyName: "Product Manager",
        trendChangePct: 88,
        trendIndex: 88,
        dedupedJobCount: 1,
        salaryChangePct: -7.22,
        sampleSize: 1,
        confidence: "low",
      },
    ],
  },
  "90d": {
    timeWindow: "90d",
    updatedAt: "2026-03-19T12:10:00.000Z",
    gainers: [],
    losers: [],
    cards: [
      {
        careerFamilyId: "backend-engineer",
        careerFamilyName: "Backend Engineer",
        trendChangePct: 1.1,
        trendIndex: 1.1,
        dedupedJobCount: 30,
        salaryChangePct: 0.5,
        sampleSize: 9,
        confidence: "low",
      },
    ],
  },
};

const loadHomepageMock = vi.fn(
  async (timeWindow: TimeWindow) => homepagePayloads[timeWindow],
);

vi.mock("../lib/loaders", async () => {
  const actual = await vi.importActual<typeof import("../lib/loaders")>(
    "../lib/loaders",
  );

  return {
    ...actual,
    loadHomepage: (timeWindow: TimeWindow) => loadHomepageMock(timeWindow),
  };
});

describe("HomePage", () => {
  it("renders top gainers, top losers, and treemap cards for the default 30d view", async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole("heading", { name: /top 5 gainers/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /top 5 losers/i })).toBeInTheDocument();
    expect(screen.getAllByText("AI Engineer").length).toBeGreaterThan(0);
    expect(screen.getByText("Product Manager")).toBeInTheDocument();

    const board = screen.getByRole("region", { name: /career market board/i });
    const cards = within(board).getAllByRole("article");

    expect(cards).toHaveLength(4);
    expect(within(cards[0]!).getByText(/jobs/i)).toBeInTheDocument();
    expect(within(cards[0]!).getByText(/salary/i)).toBeInTheDocument();
    expect(loadHomepageMock).toHaveBeenCalledWith("30d");
  });

  it("loads 30d by default and switches metric text when 7d is selected", async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText("42.4%")).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("tab", { name: "7D" }));

    expect((await screen.findAllByText("88.0%")).length).toBeGreaterThan(0);
    expect(screen.getByText("4.8%")).toBeInTheDocument();
    expect(loadHomepageMock).toHaveBeenCalledWith("7d");
  });

  it("clears the previous payload and shows loading while the next time window is still pending", async () => {
    const pending7dRequest = createDeferred<HomepagePayload>();

    loadHomepageMock.mockImplementationOnce(async () => homepagePayloads["30d"]);
    loadHomepageMock.mockImplementationOnce(() => pending7dRequest.promise);

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText("42.4%")).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("tab", { name: "7D" }));

    expect(screen.getByRole("status")).toHaveTextContent(/loading homepage data/i);
    expect(screen.queryAllByText("42.4%")).toHaveLength(0);
    expect(screen.queryByText(/window 30d/i)).not.toBeInTheDocument();

    pending7dRequest.resolve(homepagePayloads["7d"]);

    expect((await screen.findAllByText("88.0%")).length).toBeGreaterThan(0);
  });

  it("does not keep rendering the previous payload when the next time window request fails", async () => {
    loadHomepageMock.mockImplementationOnce(async () => homepagePayloads["30d"]);
    loadHomepageMock.mockImplementationOnce(async () => {
      throw new Error("7d failed");
    });

    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    expect((await screen.findAllByText("42.4%")).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("tab", { name: "7D" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /homepage data could not be loaded/i,
    );
    expect(screen.queryAllByText("42.4%")).toHaveLength(0);
    expect(screen.queryByText(/window 30d/i)).not.toBeInTheDocument();
  });

  it("filters to matching families on search and highlights the matching tile", async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    await screen.findByRole("region", { name: /career market board/i });

    fireEvent.change(screen.getByRole("searchbox", { name: /search career families/i }), {
      target: { value: "backend" },
    });

    const board = screen.getByRole("region", { name: /career market board/i });
    const cards = within(board).getAllByRole("article");
    const highlightedMatch = cards[0]!.querySelector("mark");

    expect(cards).toHaveLength(1);
    expect(
      within(cards[0]!).getByText((_, element) => {
        return element?.textContent === "Backend Engineer";
      }),
    ).toBeInTheDocument();
    expect(within(cards[0]!).getByText(/search match/i)).toBeInTheDocument();
    expect(highlightedMatch).not.toBeNull();
    expect(highlightedMatch).toHaveTextContent("Backend");
    expect(screen.queryByText("Frontend Engineer")).not.toBeInTheDocument();
  });

  it("shows a visible low-confidence treatment for low-confidence families", async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    const lowConfidenceBadge = await screen.findAllByText(/low confidence/i);

    expect(lowConfidenceBadge.length).toBeGreaterThan(0);
    expect(screen.getByText("Backend Engineer")).toBeInTheDocument();
  });

  it("exposes treemap tiles as accessible links to the matching detail route", async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    const board = await screen.findByRole("region", { name: /career market board/i });
    const aiEngineerLink = within(board).getByRole("link", { name: /ai engineer/i });

    expect(aiEngineerLink).toHaveAttribute("href", "/career/ai-engineer");
  });

  it("exposes ranking items as accessible links to the matching detail route", async () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    );

    const gainersPanel = await screen.findByRole("heading", {
      name: /top 5 gainers/i,
    });
    const gainersSection = gainersPanel.closest("section");

    expect(gainersSection).not.toBeNull();

    const aiEngineerLink = within(gainersSection as HTMLElement).getByRole("link", {
      name: /ai engineer/i,
    });

    expect(aiEngineerLink).toHaveAttribute("href", "/career/ai-engineer");
  });
});
