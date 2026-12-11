import assert from "node:assert/strict";
import test from "node:test";
import {
  computeScholarshipAmount,
  computeRemainingAfterScholarship,
  computeFixedScholarship,
  buildInstallments,
  BOURSE_POUR_ELLES_PAYABLE,
  isBoursePourEllesEligible,
  boursePourEllesEligibleLabels,
} from "./scholarship-math";

test("computes scholarship amount from total and percent", () => {
  assert.equal(computeScholarshipAmount(300000, 50), 150000);
  assert.equal(computeScholarshipAmount(310000, 100), 310000);
  assert.equal(computeScholarshipAmount(250000, 0), 0);
});

test("clamps percent between 0 and 100", () => {
  assert.equal(computeScholarshipAmount(300000, -20), 0);
  assert.equal(computeScholarshipAmount(300000, 150), 300000);
  assert.equal(computeScholarshipAmount(300000, Number.NaN), 0);
});

test("handles invalid totals safely", () => {
  assert.equal(computeScholarshipAmount(Number.NaN, 50), 0);
  assert.equal(computeScholarshipAmount(-5000, 50), 0);
});

test("computes remaining after scholarship, never negative", () => {
  assert.deepEqual(computeRemainingAfterScholarship(300000, 0, 50), {
    scholarshipAmount: 150000,
    newRemaining: 150000,
  });
  assert.deepEqual(computeRemainingAfterScholarship(300000, 100000, 100), {
    scholarshipAmount: 300000,
    newRemaining: 0,
  });
  assert.deepEqual(computeRemainingAfterScholarship(200000, 50000, 100), {
    scholarshipAmount: 200000,
    newRemaining: 0,
  });
});

test("Bourse Pour Elles: student pays a fixed 100 000 FCFA whatever the formation", () => {
  assert.equal(BOURSE_POUR_ELLES_PAYABLE, 100000);
  assert.deepEqual(computeFixedScholarship(300000, 0), {
    scholarshipAmount: 200000,
    newRemaining: 100000,
    payable: 100000,
  });
  assert.deepEqual(computeFixedScholarship(150000, 0), {
    scholarshipAmount: 50000,
    newRemaining: 100000,
    payable: 100000,
  });
  assert.deepEqual(computeFixedScholarship(90000, 0), {
    scholarshipAmount: 0,
    newRemaining: 90000,
    payable: 90000, // never pays more than the total
  });
});

test("Bourse Pour Elles: already paid amounts reduce the remaining balance", () => {
  assert.deepEqual(computeFixedScholarship(300000, 40000), {
    scholarshipAmount: 200000,
    newRemaining: 60000,
    payable: 100000,
  });
  assert.equal(computeFixedScholarship(300000, 120000).newRemaining, 0);
});

test("Bourse Pour Elles is restricted to 3 formations", () => {
  assert.equal(isBoursePourEllesEligible("developpement-web-fullstack"), true);
  assert.equal(isBoursePourEllesEligible("photographie-cadrage-et-montage-video"), true);
  assert.equal(isBoursePourEllesEligible("cybersecurite"), true);
  assert.equal(isBoursePourEllesEligible("maintenance-informatique-et-reseau"), false);
  assert.equal(isBoursePourEllesEligible("developpement-intelligence-artificielle"), false);
  assert.equal(isBoursePourEllesEligible("marketing-digital"), false);
  assert.equal(isBoursePourEllesEligible(null), false);
  assert.ok(boursePourEllesEligibleLabels().includes("Développement Web"));
  assert.ok(boursePourEllesEligibleLabels().includes("Audiovisuel"));
  assert.ok(boursePourEllesEligibleLabels().includes("Cybersécurité"));
});

test("builds installments that sum exactly to the amount", () => {
  const parts = buildInstallments(100000, 4);
  assert.equal(parts.length, 4);
  assert.equal(parts.reduce((a, b) => a + b, 0), 100000);
});

test("absorbs rounding remainder in the last installment", () => {
  const parts = buildInstallments(100001, 4);
  assert.equal(parts.length, 4);
  assert.equal(parts.reduce((a, b) => a + b, 0), 100001);
  assert.equal(parts[3], 100001 - Math.floor(100001 / 4) * 3);
});

test("returns empty array for zero amount and handles bad counts", () => {
  assert.deepEqual(buildInstallments(0, 4), []);
  assert.deepEqual(buildInstallments(50000, Number.NaN), [50000]);
  assert.deepEqual(buildInstallments(50000, -3), [50000]);
});
