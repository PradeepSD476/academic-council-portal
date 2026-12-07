import { useEffect, useState } from "react";
import { researchVaultApi } from "../../api/researchVaultApi";
import { DEPARTMENT_SUGGESTIONS, listOf } from "./researchVault";

// Lookups shared by the Research Vault tabs: research areas, department names for the
// department filter, and the faculty list for pickers.
export function useVaultData() {
  const [areas, setAreas] = useState([]);
  const [departments, setDepartments] = useState(DEPARTMENT_SUGGESTIONS);
  const [facultyOptions, setFacultyOptions] = useState([]);

  useEffect(() => {
    researchVaultApi.getAreas().then((res) => setAreas(listOf(res))).catch(() => {});
    researchVaultApi.getDepartments()
      .then((res) => {
        const fetched = listOf(res);
        if (fetched.length) setDepartments([...new Set([...fetched, ...DEPARTMENT_SUGGESTIONS])]);
      })
      .catch(() => {});
    researchVaultApi.getFaculty({ limit: 100 }).then((res) => setFacultyOptions(listOf(res))).catch(() => {});
  }, []);

  return { areas, departments, facultyOptions };
}
