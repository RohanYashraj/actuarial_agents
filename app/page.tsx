"use client";

import { useMemo, useState } from "react";
import { Authenticated, Unauthenticated, useAction, useMutation, useQuery } from "convex/react";
import { SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { api } from "../convex/_generated/api";

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-10 bg-background p-4 border-b-2 border-slate-200 dark:border-slate-800 flex flex-row justify-between items-center">
        Actuarial Agents Test Console
        <UserButton />
      </header>
      <main className="p-8 flex flex-col gap-8">
        <h1 className="text-3xl font-bold text-center">Reserving Workflow Tester</h1>
        <Authenticated>
          <ReservingTester />
        </Authenticated>
        <Unauthenticated>
          <SignInForm />
        </Unauthenticated>
      </main>
    </>
  );
}

function SignInForm() {
  return (
    <div className="flex flex-col gap-8 w-96 mx-auto">
      <p>Log in to test the reserving orchestration flow.</p>
      <SignInButton mode="modal">
        <button className="bg-foreground text-background px-4 py-2 rounded-md">
          Sign in
        </button>
      </SignInButton>
      <SignUpButton mode="modal">
        <button className="bg-foreground text-background px-4 py-2 rounded-md">
          Sign up
        </button>
      </SignUpButton>
    </div>
  );
}

function ReservingTester() {
  const createDataset = useMutation(api.reserving.createDataset);
  const runReservingWorkflow = useAction(api.reserving.runReservingWorkflow);
  const runs = useQuery(api.reserving.listMyRuns, { limit: 10 }) ?? [];

  const [datasetName, setDatasetName] = useState("sample-triangle");
  const [triangleText, setTriangleText] = useState("[[120, 160, 190], [95, 130], [70]]");
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDetails = useQuery(
    api.reserving.getRunById,
    selectedRunId ? { runId: selectedRunId as never } : "skip",
  );

  const selectedRun = useMemo(() => runs.find((run) => run._id === selectedRunId), [runs, selectedRunId]);

  if (runs === undefined) {
    return (
      <div className="mx-auto">
        <p>Loading workflow console...</p>
      </div>
    );
  }

  async function onRunWorkflow() {
    setError(null);
    setIsRunning(true);
    try {
      const trianglePayload = JSON.parse(triangleText);
      const datasetId = await createDataset({
        name: datasetName,
        payload: trianglePayload,
        sourceType: "manual",
      });
      const run = await runReservingWorkflow({
        datasetId,
        method: "chain_ladder",
        assumptions: {},
        skillId: "reserving-default",
        skillVersion: "v1",
      });
      setSelectedRunId(run.runId);
    } catch (runError) {
      setError(runError instanceof Error ? runError.message : "Failed to run workflow");
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      <div className="rounded-md border border-slate-300 dark:border-slate-700 p-4 flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Run Reserving Workflow</h2>
        <label className="text-sm font-medium">Dataset name</label>
        <input
          className="border rounded px-3 py-2 bg-transparent"
          value={datasetName}
          onChange={(e) => setDatasetName(e.target.value)}
        />
        <label className="text-sm font-medium">Triangle JSON payload</label>
        <textarea
          className="border rounded px-3 py-2 bg-transparent font-mono text-sm min-h-28"
          value={triangleText}
          onChange={(e) => setTriangleText(e.target.value)}
        />
        <button
          className="bg-foreground text-background text-sm px-4 py-2 rounded-md w-fit disabled:opacity-50"
          onClick={() => void onRunWorkflow()}
          disabled={isRunning}
        >
          {isRunning ? "Running..." : "Create Dataset + Run Reserving"}
        </button>
        {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-md border border-slate-300 dark:border-slate-700 p-4">
          <h3 className="font-semibold mb-2">Recent Runs</h3>
          {runs.length === 0 ? (
            <p className="text-sm text-slate-500">No runs yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {runs.map((run) => (
                <li key={run._id}>
                  <button
                    className={`w-full text-left p-2 rounded border ${
                      run._id === selectedRunId
                        ? "border-slate-900 dark:border-white"
                        : "border-slate-300 dark:border-slate-700"
                    }`}
                    onClick={() => setSelectedRunId(run._id)}
                  >
                    <div className="text-sm font-medium">{run._id}</div>
                    <div className="text-xs text-slate-500">Status: {run.status}</div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-md border border-slate-300 dark:border-slate-700 p-4">
          <h3 className="font-semibold mb-2">Selected Run Details</h3>
          {!selectedRunId ? (
            <p className="text-sm text-slate-500">Select a run to inspect details.</p>
          ) : (
            <div className="flex flex-col gap-2 text-sm">
              <p>
                <span className="font-medium">Run ID:</span> {selectedRunId}
              </p>
              <p>
                <span className="font-medium">Status:</span> {selectedRun?.status}
              </p>
              <div>
                <p className="font-medium">API response snapshot:</p>
                <pre className="text-xs bg-slate-100 dark:bg-slate-900 p-2 rounded overflow-auto max-h-72">
                  {JSON.stringify(runDetails, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

