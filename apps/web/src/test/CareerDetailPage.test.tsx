import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import type { CareersPayload } from "@career-trends/core";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { appRoutes } from "../router";
import { loadCareers } from "../lib/loaders";

vi.mock("../lib/loaders", async () => {
  const actual = await vi.importActual<typeof import("../lib/loaders")>(
    "../lib/loaders",
  );

  return {
    ...actual,
    loadCareers: vi.fn(),
  };
});

const mockedLoadCareers = vi.mocked(loadCareers);

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((nextResolve, nextReject) => {
    resolve = nextResolve;
    reject = nextReject;
  });

  return { promise, resolve, reject };
}

const careersPayload: CareersPayload = {
  updatedAt: "2026-03-19T12:10:00.000Z",
  careers: [
    {
      careerFamilyId: "product-manager",
      careerFamilyName: "Product Manager",
      updatedAt: "2026-03-19T12:10:00.000Z",
      confidence: "low",
      summary: {
        trendChangePct: -31.54,
        trendIndex: -31.54,
        dedupedJobCount: 1,
        salaryChangePct: 3.61,
        sampleSize: 1,
        confidence: "low",
      },
      trendSeries: [
        {
          label: "7d",
          trendIndex: 88,
          dedupedJobCount: 1,
          salaryChangePct: -7.22,
        },
        {
          label: "30d",
          trendIndex: -31.54,
          dedupedJobCount: 1,
          salaryChangePct: 3.61,
        },
        {
          label: "90d",
          trendIndex: -56.46,
          dedupedJobCount: 1,
          salaryChangePct: 3.61,
        },
      ],
      subroleClusters: [
        {
          name: "Senior Product Manager",
          jobCount: 1,
        },
      ],
      skillChanges: {
        rising: ["AI product strategy"],
        falling: ["Waterfall delivery"],
        fastestChanging: ["Prompt evaluation"],
      },
      adjacentCareerFamilies: [
        {
          careerFamilyId: "product-operations",
          careerFamilyName: "Product Operations",
        },
        {
          careerFamilyId: "project-manager",
          careerFamilyName: "Project Manager",
        },
      ],
      opinionSignals: {
        summaryWindow: "30d",
        sampleSize: 4,
        sentimentLabel: "cautious",
        topThemes: ["Headcount freeze", "AI workflow pressure"],
        keySignals: ["More cross-functional delivery expectations"],
        evidenceNote:
          "Based on 4 imported Xiaohongshu-style posts and comments in the last 30 days.",
      },
      agentInsights: {
        summaryWindow: "30d",
        marketSummary:
          "Market momentum is soft in the 30d window because sample size is thin even though salary movement is still positive.",
        opinionSummary:
          "Discussion is cautious and focuses on execution pressure, fewer net-new PM openings, and higher bar expectations.",
        riskFlags: [
          "Low market sample size in the current summary window.",
          "Discussion heat is running ahead of confirmed hiring volume.",
        ],
        transitionHints: [
          "Product Operations is adjacent when coordination and launch work dominate the current role.",
          "Project Manager is adjacent when delivery ownership outweighs roadmap shaping.",
        ],
        confidenceExplanation:
          "Confidence is limited because the current market window only contains one deduplicated posting.",
      },
    },
  ],
};

describe("CareerDetailPage", () => {
  beforeEach(() => {
    mockedLoadCareers.mockReset();
    mockedLoadCareers.mockResolvedValue(careersPayload);
  });

  it("shows a loading state on first render before the career payload resolves", () => {
    const deferred = createDeferred<CareersPayload>();
    mockedLoadCareers.mockReturnValueOnce(deferred.promise);

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/career/product-manager"],
    });

    render(<RouterProvider router={router} />);

    expect(
      screen.getByRole("status", {
        name: "",
      }),
    ).toHaveTextContent(/loading career detail/i);
    expect(
      screen.queryByRole("heading", {
        name: "Product Manager",
      }),
    ).not.toBeInTheDocument();
  });

  it("shows only the error alert when the career loader fails", async () => {
    mockedLoadCareers.mockRejectedValueOnce(new Error("network failure"));

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/career/product-manager"],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("alert", {
        name: "",
      }),
    ).toHaveTextContent(/career detail data could not be loaded/i);
    expect(
      screen.queryByRole("heading", {
        name: "Product Manager",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("region", {
        name: /trend chart/i,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: /upload resume \(coming later\)/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("shows the not-found branch when the route career id is missing from the payload", async () => {
    mockedLoadCareers.mockResolvedValueOnce({
      ...careersPayload,
      careers: [],
    });

    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/career/unknown-career"],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("heading", {
        name: /career family not found/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/does not match the generated detail payload/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("region", {
        name: /trend chart/i,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: /upload resume \(coming later\)/i,
      }),
    ).not.toBeInTheDocument();
  });

  it("renders the market metrics, trend chart, and transition placeholder for a routed career id", async () => {
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/career/product-manager"],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("heading", {
        name: "Product Manager",
      }),
    ).toBeInTheDocument();

    expect(screen.getByText("Deduplicated job count")).toBeInTheDocument();
    expect(screen.getByText("30d trend change")).toBeInTheDocument();
    expect(screen.getByText("Salary change")).toBeInTheDocument();
    expect(screen.getByText("Sample size")).toBeInTheDocument();
    expect(screen.getByText("Updated")).toBeInTheDocument();

    expect(
      screen.getByRole("region", {
        name: /trend chart/i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("region", {
        name: /subrole list/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", {
        name: /skill-change summary/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", {
        name: /opinion signals/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/headcount freeze/i)).toBeInTheDocument();
    expect(screen.getByText(/ai workflow pressure/i)).toBeInTheDocument();
    expect(
      screen.getByRole("region", {
        name: /agent insights/i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/market momentum is soft in the 30d window/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/discussion heat is running ahead of confirmed hiring volume/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/product operations is adjacent/i),
    ).toBeInTheDocument();

    const uploadButton = screen.getByRole("button", {
      name: /upload resume \(coming later\)/i,
    });
    expect(uploadButton).toBeDisabled();

    const adjacentSection = screen.getByRole("navigation", {
      name: /adjacent career families/i,
    });
    expect(
      within(adjacentSection).getByRole("link", {
        name: "Product Operations",
      }),
    ).toHaveAttribute("href", "/career/product-operations");
    expect(
      within(adjacentSection).getByRole("link", {
        name: "Project Manager",
      }),
    ).toHaveAttribute("href", "/career/project-manager");
  });
});
