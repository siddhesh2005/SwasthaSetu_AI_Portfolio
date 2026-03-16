import React, { useState } from 'react';

export default function TestRegistration() {
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testRegistration = async () => {
    setLoading(true);
    setResult('');

    await new Promise((resolve) => setTimeout(resolve, 500));

    try {
      const storageKey = "app:registeredPatients";
      let existing: any[] = [];
      try {
        existing = JSON.parse(localStorage.getItem(storageKey) || "[]");
      } catch {
        existing = [];
      }

      const testEmail = "test@example.com";
      if (existing.some((u: any) => u.email?.toLowerCase() === testEmail)) {
        setResult(`Note: test@example.com already registered.\nExisting patients: ${JSON.stringify(existing, null, 2)}`);
        return;
      }

      const newPatient = {
        id: `P-${Date.now()}`,
        name: "Test User",
        email: testEmail,
        password: "password123",
        dob: "1990-01-01",
        gender: "male",
        contact: "1234567890",
        address: { city: "Test City", state: "Test State", country: "Test Country" },
        height: "170",
        weight: "70",
        dosha: "Vata",
        role: "patient",
      };

      localStorage.setItem(storageKey, JSON.stringify([...existing, newPatient]));
      setResult(`Success: Test patient registered in localStorage.\n${JSON.stringify(newPatient, null, 2)}`);
    } catch (err: any) {
      setResult(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Test Registration (localStorage)</h1>
      <button
        onClick={testRegistration}
        disabled={loading}
        className="bg-blue-500 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {loading ? 'Testing...' : 'Test Registration'}
      </button>

      {result && (
        <pre className="mt-4 p-4 bg-gray-100 rounded overflow-auto text-sm">
          {result}
        </pre>
      )}
    </div>
  );
}