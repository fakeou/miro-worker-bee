import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import type { MethodologyPayload } from "@career-trends/core";
import {
  MemoryRouter,
  RouterProvider,
  createMemoryRouter,
} from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "../App";
import { loadMethodology } from "../lib/loaders";
import { DataMethodologyPage } from "../pages/DataMethodologyPage";
import { appRoutes } from "../router";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });

  return { promise, resolve, reject };
}

vi.mock("../lib/loaders", async () => {
  const actual = await vi.importActual<typeof import("../lib/loaders")>(
    "../lib/loaders",
  );

  return {
    ...actual,
    loadMethodology: vi.fn(),
  };
});

const mockedLoadMethodology = vi.mocked(loadMethodology);

const methodologyPayload: MethodologyPayload = {
  updatedAt: "2026-03-19T12:10:00.000Z",
  trendFormulaVersion: "v1-weighted-deltas",
  weights: {
    jobDeltaPct: 0.7,
    salaryDeltaPct: 0.3,
  },
  confidenceRules: {
    high: "sampleSize >= 3",
    medium: "sampleSize === 2",
    low: "sampleSize <= 1",
  },
  notes: [
    "Each family is deduplicated within each time window before aggregation.",
    "Job demand is normalized as postings-per-day for 7d, 30d, and 90d windows.",
    "jobDeltaPct compares the current window against the average postings-per-day across the family's windows with postings.",
    "salaryDeltaPct compares the current window median salary against the average median salary across the family's windows with salary data.",
    "If the current window does not have enough salary data, salaryDeltaPct is treated as 0 for trend scoring and salaryChangePct is emitted as null.",
    "trendChangePct matches trendIndex in V1 for a single deterministic score.",
    "Imported source categories currently include Boss-style job records plus Xiaohongshu-style opinion posts and comments.",
    "A fixed snapshot date of 2026-03-23T00:00:00.000Z is used to assign deterministic 7d, 30d, and 90d windows.",
    "Opinion signals remain detail-only context and do not change homepage trend ranking in V1.",
    "Agent insights are generated offline as deterministic structured summaries rather than live model calls.",
  ],
};

describe("DataMethodologyPage", () => {
  beforeEach(() => {
    mockedLoadMethodology.mockReset();
    mockedLoadMethodology.mockResolvedValue(methodologyPayload);
  });

  it("shows a loading state before the methodology payload resolves", () => {
    const deferred = createDeferred<MethodologyPayload>();
    mockedLoadMethodology.mockReturnValueOnce(deferred.promise);

    render(
      <MemoryRouter>
        <DataMethodologyPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        name: /loading methodology/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("status", {
        name: "",
      }),
    ).toHaveTextContent(/loading methodology/i);
  });

  it("shows an error state when the methodology loader fails", async () => {
    mockedLoadMethodology.mockRejectedValueOnce(new Error("network failure"));

    render(
      <MemoryRouter>
        <DataMethodologyPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("alert", {
        name: "",
      }),
    ).toHaveTextContent(/methodology data could not be loaded/i);
    expect(
      screen.getByRole("link", {
        name: /return to overview/i,
      }),
    ).toHaveAttribute("href", "/");
  });

  it("renders metric definitions and known limitations from the async methodology payload", async () => {
    render(
      <MemoryRouter>
        <DataMethodologyPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: /metric definitions/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /known limitations/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/sampleSize >= 3/i)).toBeInTheDocument();
    expect(screen.getByText(/postings-per-day/i)).toBeInTheDocument();
  });

  it("shows source categories, update cadence, and machine-readable method links", async () => {
    render(
      <MemoryRouter>
        <DataMethodologyPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", {
        name: /source categories/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/imported boss-style job records/i)).toBeInTheDocument();
    expect(
      screen.getByText(/imported xiaohongshu-style discussion posts and comments/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /update cadence/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/stored payloads refresh whenever the data service completes a sync/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/fixed snapshot date/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /detail-only insight rules/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/deterministic structured summaries rather than live model calls/i),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(
        /detail-only context and do not change homepage trend ranking/i,
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", {
        name: /methodology json/i,
      }),
    ).toHaveAttribute("href", "/api/methodology");
    expect(
      screen.getByRole("link", {
        name: /career detail data/i,
      }),
    ).toHaveAttribute("href", "/api/careers");
    expect(
      screen.getByRole("link", {
        name: /repository readme/i,
      }),
    ).toHaveAttribute("href", "/repository-readme.md");
  });

  it("maps note-driven explanations by meaning instead of relying on note order", async () => {
    mockedLoadMethodology.mockResolvedValueOnce({
      ...methodologyPayload,
      notes: [
        methodologyPayload.notes[9],
        methodologyPayload.notes[3],
        methodologyPayload.notes[1],
        methodologyPayload.notes[7],
        methodologyPayload.notes[0],
        methodologyPayload.notes[6],
        methodologyPayload.notes[4],
        methodologyPayload.notes[8],
        methodologyPayload.notes[2],
        methodologyPayload.notes[5],
      ],
    });

    render(
      <MemoryRouter>
        <DataMethodologyPage />
      </MemoryRouter>,
    );

    await screen.findByRole("heading", {
      name: /metric definitions/i,
    });

    const dedupedJobCountCard = screen
      .getByText(/deduplicated job count/i)
      .closest(".methodology-definition-card");
    expect(dedupedJobCountCard).not.toBeNull();
    expect(
      within(dedupedJobCountCard as HTMLElement).getByText(
        /deduplicated within each time window before aggregation/i,
      ),
    ).toBeInTheDocument();

    const jobDemandNormalizationCard = screen
      .getByText(/job demand normalization/i)
      .closest(".methodology-definition-card");
    expect(jobDemandNormalizationCard).not.toBeNull();
    expect(
      within(jobDemandNormalizationCard as HTMLElement).getByText(
        /job demand is normalized as postings-per-day/i,
      ),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/salarychangepct is emitted as null/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/trendchangepct matches trendindex/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /boss-style job records plus xiaohongshu-style opinion posts and comments/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/deterministic structured summaries rather than live model calls/i),
    ).toBeInTheDocument();
  });
});

describe("app shell routing", () => {
  beforeEach(() => {
    mockedLoadMethodology.mockReset();
    mockedLoadMethodology.mockResolvedValue(methodologyPayload);
  });

  it("renders the app shell with a methodology entry point", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByText(/career trends/i)).toBeInTheDocument();

    const nav = screen.getByRole("navigation", {
      name: /primary/i,
    });
    expect(
      within(nav).getByRole("link", {
        name: /methodology/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders the methodology route inside the app shell", async () => {
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/methodology"],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("heading", {
        name: /data methodology/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /metric definitions/i,
      }),
    ).toBeInTheDocument();
  });
});
