export const routes = {
  home_dashboard: "Home",
  projects: "Projects",
  project_detail: "Project",
  project_wizard: "New project",
  data_hub: "Data Hub",
  spreadsheet_import_wizard: "Import preparation",
  form_builder: "Collection forms",
  insights_analysis_builder: "Insights",
  more_modules: "More",
  health_outreach_encounter: "Encounter",
  laboratory_queue: "Laboratory register",
  kumba_district_supervision: "Supervision",
  meal_indicators: "MEAL",
  finance_grants: "Finance",
  people_partners: "People",
  document_library: "Documents",
  governance_safeguarding: "Governance",
  research_exports: "Research",
  settings_dictionaries: "Settings",
  staff_sign_in: "Sign in",
} as const;
export type Route = keyof typeof routes;
export type Navigate = (route: Route) => void;
export const tabs: { route: Route; label: string; icon: string }[] = [
  { route: "home_dashboard", label: "Home", icon: "⌂" },
  { route: "projects", label: "Projects", icon: "▦" },
  { route: "data_hub", label: "Data", icon: "▤" },
  { route: "insights_analysis_builder", label: "Insights", icon: "▥" },
  { route: "more_modules", label: "More", icon: "•••" },
];
