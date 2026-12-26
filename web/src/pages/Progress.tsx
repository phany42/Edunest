import { platform } from "../platform";
import type { Report } from "../platform/types";
import { Loaded } from "../ui";
import { useLoad } from "../useLoad";
import { ReportView } from "./ReportView";

const loadReport = () => platform.report();

export function Progress() {
  const report = useLoad(loadReport);
  return (
    <>
      <h1>Your progress</h1>
      <p>Your parent sees this same report once they have approved your account. Your notes stay private.</p>
      <Loaded from={report}>{(value: Report) => <ReportView report={value} />}</Loaded>
    </>
  );
}
