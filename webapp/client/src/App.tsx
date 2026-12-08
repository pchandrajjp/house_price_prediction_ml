import { FormEvent, useState } from "react";
import { api } from "./api/client";

interface HouseField {
  name: string;
  label: string;
  inputType: "number" | "select";
  options?: Array<{ value: string; label: string }>;
  step?: string;
  placeholder?: string;
  helpText?: string;
}

const HOUSE_FIELDS: HouseField[] = [
  {
    name: "LotArea",
    label: "Plot Size (sq ft)",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 8500",
    helpText: "Total area of the plot in square feet"
  },
  {
    name: "OverallQual",
    label: "Construction Quality (1-10)",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 7",
    helpText: "1 = low quality, 10 = premium"
  },
  {
    name: "OverallCond",
    label: "Current Condition (1-10)",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 6",
    helpText: "Overall house condition today"
  },
  {
    name: "YearBuilt",
    label: "Built Year",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 2004",
    helpText: "Year when house was first built"
  },
  {
    name: "YearRemodAdd",
    label: "Last Renovation Year",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 2015",
    helpText: "If never renovated, same as built year"
  },
  {
    name: "GrLivArea",
    label: "Living Area (sq ft)",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 1710",
    helpText: "Interior above-ground living space"
  },
  {
    name: "BedroomAbvGr",
    label: "Bedrooms",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 3",
    helpText: "Number of bedrooms"
  },
  {
    name: "TotRmsAbvGrd",
    label: "Total Rooms",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 7",
    helpText: "Total rooms above ground floor"
  },
  {
    name: "FullBath",
    label: "Full Bathrooms",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 2",
    helpText: "Bathrooms with shower/tub"
  },
  {
    name: "HalfBath",
    label: "Half Bathrooms",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 1",
    helpText: "Bathrooms with toilet + sink only"
  },
  {
    name: "GarageCars",
    label: "Garage Capacity",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 2",
    helpText: "How many cars fit in garage"
  },
  {
    name: "GarageArea",
    label: "Garage Area (sq ft)",
    inputType: "number",
    step: "1",
    placeholder: "e.g. 500",
    helpText: "Approximate total garage area"
  },
  {
    name: "MSZoning",
    label: "Area Type (Zoning)",
    inputType: "select",
    options: [
      { value: "RL", label: "RL — Residential Low Density" },
      { value: "RM", label: "RM — Residential Medium Density" },
      { value: "FV", label: "FV — Floating Village Residential" },
      { value: "RH", label: "RH — Residential High Density" },
      { value: "C (all)", label: "C (all) — Commercial" }
    ],
    helpText: "Choose area zoning type"
  },
  {
    name: "Neighborhood",
    label: "Neighborhood",
    inputType: "select",
    options: [
      { value: "NAmes", label: "NAmes — North Ames" },
      { value: "CollgCr", label: "CollgCr — College Creek" },
      { value: "OldTown", label: "OldTown — Old Town" },
      { value: "Edwards", label: "Edwards — Edwards Area" },
      { value: "Somerst", label: "Somerst — Somerset" },
      { value: "NridgHt", label: "NridgHt — Northridge Heights" }
    ],
    helpText: "Choose nearest neighborhood"
  },
  {
    name: "HouseStyle",
    label: "House Style",
    inputType: "select",
    options: [
      { value: "1Story", label: "1Story — One Story" },
      { value: "2Story", label: "2Story — Two Story" },
      { value: "1.5Fin", label: "1.5Fin — One and Half Story (Finished)" },
      { value: "SLvl", label: "SLvl — Split Level" }
    ],
    helpText: "Pick the closest house style"
  }
];

const DEFAULT_FORM_VALUES = HOUSE_FIELDS.reduce<Record<string, string>>((acc, field) => {
  acc[field.name] = field.inputType === "number" ? "" : field.options?.[0]?.value ?? "";
  return acc;
}, {});

function getErrorMessage(error: unknown): string {
  const possible = error as {
    response?: { data?: { message?: string; error?: string } };
    message?: string;
  };

  const backendMessage = possible.response?.data?.message;
  const backendError = possible.response?.data?.error;

  if (backendMessage && backendError) {
    return `${backendMessage} ${backendError}`;
  }

  return backendMessage ?? backendError ?? possible.message ?? String(error);
}

export function App() {
  const [formValues, setFormValues] = useState<Record<string, string>>(DEFAULT_FORM_VALUES);
  const [singlePrediction, setSinglePrediction] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string>("Fill house details and click Predict.");

  function updateFormValue(name: string, value: string) {
    setFormValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSinglePredict(event: FormEvent) {
    event.preventDefault();

    const missingFields = HOUSE_FIELDS.filter(
      (field) => field.inputType === "number" && !(formValues[field.name] ?? "").trim()
    ).map((field) => field.label);

    if (missingFields.length > 0) {
      setMessage(`Please fill required fields: ${missingFields.slice(0, 3).join(", ")}${missingFields.length > 3 ? "..." : ""}`);
      return;
    }

    setLoading(true);
    setMessage("Predicting...");

    try {
      const payload: Record<string, string | number> = {};

      HOUSE_FIELDS.forEach((field: HouseField) => {
        const name = field.name;
        const raw = formValues[name] ?? "0";

        if (field.inputType === "select") {
          payload[name] = raw;
          return;
        }

        const asNumber = Number(raw);
        payload[name] = Number.isNaN(asNumber) ? raw : asNumber;
      });

      const { data } = await api.post<{ predictedPrice: number }>("/ml/predict", { input: payload });
      setSinglePrediction(data.predictedPrice);
      setMessage("Prediction complete.");
    } catch (error) {
      setMessage(`Prediction failed: ${getErrorMessage(error)}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <h1>House Price Prediction</h1>
        <p>Single House Price Estimator</p>
      </header>

      <p className="status">{loading ? "Working..." : message}</p>

      <section className="card">
        <h2>Single Prediction</h2>
        <p>Simple form: fill basic house details (examples shown), then click Predict.</p>
        <form onSubmit={handleSinglePredict}>
          <div className="grid">
            {HOUSE_FIELDS.map((field: HouseField) => (
              <label key={field.name} className="field">
                <span>{field.label}</span>
                {field.inputType === "select" ? (
                  <select
                    value={formValues[field.name] ?? ""}
                    onChange={(event) => updateFormValue(field.name, event.target.value)}
                  >
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    step={field.step ?? "any"}
                    value={formValues[field.name] ?? ""}
                    onChange={(event) => updateFormValue(field.name, event.target.value)}
                    placeholder={field.placeholder ?? "Enter value"}
                  />
                )}
                {field.helpText && <small className="hint">{field.helpText}</small>}
              </label>
            ))}
          </div>
          <button type="submit" disabled={loading}>Predict</button>
        </form>
        {singlePrediction !== null && (
          <div className="result">Estimated Sale Price: ${singlePrediction.toLocaleString()}</div>
        )}
      </section>
    </div>
  );
}
