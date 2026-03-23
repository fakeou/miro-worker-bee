import "@testing-library/jest-dom/vitest";
import { render, screen } from "@testing-library/react";
import type {
  HomepagePayload,
  MethodologyPayload,
  TimeWindow,
} from "@career-trends/core";
import {
  MemoryRouter,
  RouterProvider,
  createMemoryRouter,
} from "react-router-dom";
import { describe, expect, it } from "vitest";

import { App } from "../App";
import { loadHomepage, loadMethodology } from "../lib/loaders";
import { appRoutes } from "../router";

const homepageLoader: (timeWindow: TimeWindow) => Promise<HomepagePayload> =
  loadHomepage;
const methodologyLoader: () => Promise<MethodologyPayload> = loadMethodology;

void homepageLoader;
void methodologyLoader;

describe("app shell routing", () => {
  it("renders the app shell with a methodology entry point", () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>,
    );

    expect(screen.getByText(/career trends/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: /methodology/i,
      }),
    ).toBeInTheDocument();
  });

  it("renders the methodology placeholder route", async () => {
    const router = createMemoryRouter(appRoutes, {
      initialEntries: ["/methodology"],
    });

    render(<RouterProvider router={router} />);

    expect(
      await screen.findByRole("heading", {
        name: /data methodology/i,
      }),
    ).toBeInTheDocument();
  });
});
