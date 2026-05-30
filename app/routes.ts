import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("by-year", "routes/by-year.tsx"),
  route("by-topic", "routes/by-topic.tsx"),
  route("exercise-generator", "routes/exercise-generator.tsx"),
  route("analysis", "routes/analysis.tsx"),
  route("roadmap", "routes/roadmap.tsx"),
  route("admin", "routes/admin.tsx"),
  route("question-management", "routes/question-management.tsx"),
  route("sign-in/*", "routes/sign-in.tsx"),
  route("sign-up/*", "routes/sign-up.tsx"),
] satisfies RouteConfig;
