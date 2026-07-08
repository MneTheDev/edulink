import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

const GOOGLE_FORM_URL = "https://docs.google.com/forms/d/e/1FAIpQLSeQMLqVM6d7xz8zl1i2gw3GUxe-V_Xssk3vELT9WfESiZYTTg/viewform?usp=header";

export const Route = createFileRoute("/student/apply/form")({
  component: GoogleFormRedirect,
});

function GoogleFormRedirect() {
  useEffect(() => {
    // Redirect the current tab to the external Google Form
    window.location.href = GOOGLE_FORM_URL;
  }, []);
  return null;
}
