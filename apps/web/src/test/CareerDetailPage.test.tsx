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
    },
  ],
};

describe("CareerDetailPage", () => {
  beforeEach(() => {
    mockedLoadCareers.mockReset();
    mockedLoadCareers.mockResolvedValue(careersPayload);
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
