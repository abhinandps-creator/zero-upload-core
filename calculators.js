"use strict";

(async () => {
  const root = document.getElementById("tool");
  const status = document.getElementById("status");
  if (!root) return;
  let core = window.ZeroUploadCore;
  if (!core) {
    try {
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "/tool-core.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error("The local calculation engine could not be loaded."));
        document.head.append(script);
      });
      core = window.ZeroUploadCore;
    } catch (error) {
      if (status) status.textContent = error.message;
      return;
    }
  }
  if (!core) {
    if (status) status.textContent = "The local calculation engine is unavailable. Refresh this page and try again.";
    return;
  }

  const labels = {
    percent: "Percentage calculator",
    discount: "Discount calculator",
    gst: "GST calculator",
    emi: "EMI / loan calculator",
    simple: "Simple interest calculator",
    compound: "Compound interest calculator",
    age: "Age calculator",
    date: "Date difference calculator",
    bmi: "BMI calculator",
    cagr: "CAGR calculator",
    margin: "Profit margin calculator",
    tip: "Tip and bill split calculator"
  };
  const help = {
    percent: "Find what one percentage is worth of a number. Example: 20% of 150 is 30.",
    discount: "Enter the original price and discount percentage to calculate your saving and final price.",
    gst: "Enter the amount before GST and the applicable GST rate. Keep all amounts in the same currency.",
    emi: "Estimate a monthly loan payment from the amount borrowed, annual interest rate and tenure in months. Fees and lender rules can change the actual payment.",
    simple: "Estimate interest calculated on the original principal only.",
    compound: "Estimate growth when interest is added to the balance at regular intervals.",
    age: "Enter your date of birth and choose an optional date to calculate your exact age. Leave the second date set to today for your current age.",
    date: "Count the calendar days between two dates. The start date is not counted as an extra day.",
    bmi: "Calculate BMI from weight in kilograms and height in centimetres. Adult categories are screening references, not a diagnosis.",
    cagr: "Calculate the compound annual growth rate between beginning and ending values.",
    margin: "Calculate profit and profit margin from revenue or selling price and cost.",
    tip: "Add a tip to a bill and divide the total evenly among a chosen number of people."
  };
  const definitions = {
    percent: [
      ["a", "Percentage (%)", "20", "Enter the percentage, such as 20."],
      ["b", "Number", "150", "Enter the number you want to calculate a percentage of."]
    ],
    discount: [
      ["a", "Original price (currency units)", "100", "Use the same currency in all price fields."],
      ["b", "Discount (%)", "10", "Enter a value from 0 to 100."]
    ],
    gst: [
      ["a", "Amount before GST (currency units)", "1000", "Use the same currency for both amount fields."],
      ["b", "GST rate (%)", "18", "Enter the applicable tax rate."]
    ],
    emi: [
      ["a", "Loan amount (currency units)", "100000", "Enter the amount borrowed."],
      ["b", "Annual interest rate (%)", "9", "Enter the yearly rate, not the monthly rate."],
      ["c", "Tenure (months)", "12", "Enter the repayment term in whole months."]
    ],
    simple: [
      ["a", "Principal (currency units)", "10000", "The starting amount."],
      ["b", "Annual interest rate (%)", "5", "Enter the yearly rate."],
      ["c", "Time (years)", "2", "Enter the duration in years."]
    ],
    compound: [
      ["a", "Principal (currency units)", "10000", "The starting amount."],
      ["b", "Annual interest rate (%)", "5", "Enter the yearly rate."],
      ["c", "Time (years)", "2", "Enter the duration in years."],
      ["d", "Compounding periods per year", "12", "For example, 12 means monthly compounding."]
    ],
    age: [
      ["a", "Date of birth", "", "Choose your date of birth. Future dates are not accepted."],
      ["b", "Calculate age on", "", "Defaults to today. Choose an earlier date to calculate historical age."]
    ],
    date: [
      ["a", "Start date", "2026-01-01", "Choose the first date."],
      ["b", "End date", "2026-12-07", "Choose the second date."]
    ],
    bmi: [
      ["a", "Weight (kg)", "70", "Enter weight in kilograms."],
      ["b", "Height (cm)", "170", "Enter height in centimetres."]
    ],
    cagr: [
      ["a", "Beginning value", "10000", "Enter a starting value above zero."],
      ["b", "Ending value", "15000", "Enter the value at the end of the period."],
      ["c", "Number of years", "3", "Enter a duration above zero."]
    ],
    margin: [
      ["a", "Revenue or selling price", "150", "Enter the total sales value."],
      ["b", "Cost", "100", "Enter the associated cost."]
    ],
    tip: [
      ["a", "Bill amount (currency units)", "1000", "Enter the bill before tip."],
      ["b", "Tip (%)", "10", "Enter the tip rate."],
      ["c", "Number of people", "2", "Enter a whole number of people."]
    ]
  };

  const element = (tag, className, text) => {
    const result = document.createElement(tag);
    if (className) result.className = className;
    if (text !== undefined) result.textContent = text;
    return result;
  };
  const iconSvg = name => {
    const paths = {
      calculate: '<rect x="4" y="3" width="16" height="18" rx="2"/><rect x="8" y="7" width="8" height="3" rx="1"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
      copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
      reset: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
      tool: '<path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/><path d="m19 14 1.1 2.1L22 17l-1.9 1L19 20l-1-2-2-1 2-1 1-2Z"/>',
      birthday: '<rect x="3" y="10" width="18" height="11" rx="2"/><path d="M7 10V7m5 3V4m5 6V7M3 15h18"/><path d="M7 4h.01M17 4h.01"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
      hourglass: '<path d="M6 2h12M6 22h12M7 2c0 5 5 6 5 10s-5 5-5 10m10-20c0 5-5 6-5 10s5 5 5 10"/>',
      party: '<path d="m5 3 14 14M5 3l-2 8 8-2M14 14l-3 7 7-3"/><path d="m19 3 .5 2.5L22 6l-2.5.5L19 9l-.5-2.5L16 6l2.5-.5L19 3Z"/>'
    };
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = paths[name] || paths.tool;
    return svg;
  };

  const button = (text, secondary) => {
    const result = element("button", secondary ? "btn secondary" : "btn");
    result.type = "button";
    const iconName = /calculate/i.test(text) ? "calculate" : /copy/i.test(text) ? "copy" : /download|export/i.test(text) ? "download" : /reset|clear/i.test(text) ? "reset" : "tool";
    const icon = element("span", "btn__icon");
    icon.append(iconSvg(iconName));
    result.append(icon, element("span", "", text));
    return result;
  };
  const setStatus = message => { if (status) status.textContent = message; };
  const copy = async text => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied the result.");
    } catch {
      setStatus("Clipboard access is unavailable. Select the result and copy it manually.");
    }
  };
  const today = () => {
    const date = new Date();
    return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
  };

  // The calculator registry is derived from the implemented action definitions.
  // It remains available offline and cannot silently omit calculator actions.
  const actions = Object.keys(labels).map(action => ({ action }));
  const byAction = new Map(actions.map(item => [item.action, item]));

  const requested = document.body.dataset.calculatorAction || new URLSearchParams(location.search).get("calculator") || "percent";
  const dedicated = Boolean(document.body.dataset.calculatorAction);

  const selectorField = element("div", "field");
  const selectorLabel = element("label", "", "Choose a calculator");
  selectorLabel.htmlFor = "calculator-action";
  const selector = document.createElement("select");
  selector.id = "calculator-action";
  actions.forEach(item => {
    const option = element("option", "", labels[item.action]);
    option.value = item.action;
    selector.append(option);
  });
  selectorField.append(selectorLabel, selector);
  selectorField.hidden = dedicated;
  root.append(selectorField);

  const explanation = element("p", "tool-help");
  const fields = element("div", "calculator-fields");
  const output = element("div", "calculator-result result");
  output.setAttribute("aria-live", "polite");
  output.textContent = "Enter your values, then select Calculate.";
  root.append(explanation, fields, output);

  const controls = element("div", "actions");
  const calculateButton = button("Calculate");
  const copyButton = button("Copy result", true);
  const resetButton = button("Reset", true);
  controls.append(calculateButton, copyButton, resetButton);
  root.append(controls);

  let currentAction = "percent";
  let inputs = [];

  function buildFields(action) {
    fields.replaceChildren();
    inputs = [];
    definitions[action].forEach(([key, labelText, defaultValue, hint]) => {
      const wrapper = element("div", "field");
      const id = "calculator-" + key;
      const label = element("label", "", labelText);
      label.htmlFor = id;
      // The age "calculate on" field is also a date, despite its label
      // not containing the word "date". Use native date inputs for all date actions.
      const isDate = action === "age" || action === "date";
      const input = document.createElement("input");
      input.id = id;
      input.type = isDate ? "date" : "number";
      input.step = "any";
      if (defaultValue) input.value = defaultValue;
      if (action === "age" && key === "b") input.value = today();
      if (action === "age" && key === "a") input.max = today();
      if (action === "age" && key === "b") input.min = inputs[0]?.input.value || "";
      if (isDate) input.setAttribute("autocomplete", "off");
      if (action === "age" && key === "a") {
        input.addEventListener("change", () => {
          const targetDate = fields.querySelector("#calculator-b");
          if (targetDate) targetDate.min = input.value || "";
        });
      }
      wrapper.append(label, input, element("p", "hint", hint));
      fields.append(wrapper);
      inputs.push({ key, input });
    });
    explanation.textContent = help[action];
    output.textContent = "Enter your values, then select Calculate.";
  }

  function selectAction(action) {
    currentAction = byAction.has(action) ? action : "percent";
    selector.value = currentAction;
    buildFields(currentAction);
    setStatus("Ready. " + help[currentAction]);
  }

  selector.addEventListener("change", () => selectAction(selector.value));
  calculateButton.addEventListener("click", () => {
    const values = Object.fromEntries(inputs.map(item => [item.key, item.input.value]));
    if (currentAction === "age" && !values.b) values.b = today();
    try {
      const lines = core.calculate(currentAction, values);
      output.replaceChildren();
      lines.forEach((line, index) => {
        const row = element("div", "calculator-result__row" + (currentAction === "age" ? " calculator-result__row--age" : ""));
        if (currentAction === "age") {
          const marks = { "Age": "birthday", "Total months": "calendar", "Total days": "hourglass", "Next birthday": "party" };
          const mark = element("span", "calculator-result__icon");
          mark.append(iconSvg(marks[line.label] || "tool"));
          mark.setAttribute("aria-hidden", "true");
          row.append(mark);
        }
        row.append(element("span", "calculator-result__label", line.label), element("strong", "calculator-result__value", line.value));
        output.append(row);
      });
      if (currentAction === "age") output.classList.add("calculator-result--age");
      else output.classList.remove("calculator-result--age");
      setStatus("Calculated locally. Verify important financial, health or date-related results independently.");
    } catch (error) {
      output.textContent = "Your result will appear here after you correct the inputs.";
      setStatus(error.message || "The values could not be calculated.");
    }
  });
  copyButton.addEventListener("click", () => {
    const text = Array.from(output.querySelectorAll(".calculator-result__row"))
      .map(row => row.children[0].textContent + ": " + row.children[1].textContent)
      .join("\n");
    if (!text) return setStatus("Calculate a result before copying.");
    copy(text);
  });
  resetButton.addEventListener("click", () => {
    buildFields(currentAction);
    setStatus("Values reset.");
  });

  fields.addEventListener("keydown", event => {
    if (event.key === "Enter" && currentAction === "age") {
      event.preventDefault();
      calculateButton.click();
    }
  });

  selectAction(requested);
})();