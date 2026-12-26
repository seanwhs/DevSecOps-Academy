// Vitest setup: jsdom + Testing Library matchers + localStorage hygiene.
import { afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";

afterEach(() => {
  localStorage.clear();
});
