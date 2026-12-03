import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

// Returns a function that sends the user back to the login page when the backend says the
// session is no longer valid (HTTP 401). It returns true when it handled the error.
export function useAuthErrorHandler() {
  const navigate = useNavigate();

  return useCallback(
    (err) => {
      if (err?.status !== 401) return false;
      navigate("/login", {
        replace: true,
        state: { message: "Your session has expired. Please log in again." },
      });
      return true;
    },
    [navigate],
  );
}
