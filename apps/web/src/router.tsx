import { createBrowserRouter, type RouteObject } from "react-router-dom";

import { App } from "./App";
import { CareerDetailPage } from "./pages/CareerDetailPage";
import { DataMethodologyPage } from "./pages/DataMethodologyPage";
import { HomePage } from "./pages/HomePage";

export const appRoutes: RouteObject[] = [
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: "career/:careerId",
        element: <CareerDetailPage />,
      },
      {
        path: "methodology",
        element: <DataMethodologyPage />,
      },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
