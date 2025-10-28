"use client";

import { useEffect, useState } from "react";
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from "firebase/auth";
import { auth } from "@/app/lib/firebase";

declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    confirmationResult?: ConfirmationResult;
  }
}

export default function PhoneAuthForm() {
  const [phoneNumber, setPhoneNumber] = useState("+995");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [loading, setLoading] = useState(false);

  // reCAPTCHA setup: მხოლოდ ერთხელ
  useEffect(() => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
        size: "invisible",
      });
    }
  }, []);

  // SMS-ის გაგზავნა
  const sendCode = async () => {
    const formatted = phoneNumber.trim();

    // ვალიდაცია: ქართული ნომერი ფორმატი +9955XXXXXXXX
    const phoneRegex = /^\+9955\d{8}$/;
    if (!phoneRegex.test(formatted)) {
      return alert("გთხოვ შეიყვანე სწორი ქართული ნომერი ფორმატით: +9955XXXXXXXX");
    }

    setLoading(true);

    try {
      const confirmationResult = await signInWithPhoneNumber(
        auth,
        formatted,
        window.recaptchaVerifier!
      );
      window.confirmationResult = confirmationResult;
      setStep("code");
    } catch (error: any) {
      console.error("SMS not sent:", error);
      alert("ვერ გაიგზავნა SMS: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // კოდის დამოწმება
  const verifyCode = async () => {
    if (!window.confirmationResult) return alert("გთხოვ ჯერ ნომერი შეიყვანე და SMS მიიღო!");
    setLoading(true);

    try {
      const result = await window.confirmationResult.confirm(code);
      alert("ავტორიზაცია წარმატებით დასრულდა!");
      console.log("User signed in:", result.user);
    } catch (error: any) {
      console.error("Verification failed:", error);
      alert("კოდი არასწორია: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 p-6">
      {step === "phone" ? (
        <>
          <input
            type="tel"
            placeholder="+9955XXXXXXXX"
            value={phoneNumber}
            onChange={(e) => {
              // ავტომატურად ატრიალებს +995 პრეფიქსს
              let value = e.target.value.replace(/\D/g, ""); // მხოლოდ ციფრები
              if (!value.startsWith("995")) value = "995" + value;
              value = "+" + value.slice(0, 12); // მხოლოდ მაქსიმუმ 12 სიმბოლო
              setPhoneNumber(value);
            }}
            className="border p-2 rounded w-64 text-center"
          />
          <div id="recaptcha-container"></div>
          <button
            onClick={sendCode}
            disabled={loading}
            className={`${
              loading ? "bg-gray-400" : "bg-blue-500 hover:bg-blue-600"
            } text-white px-4 py-2 rounded transition`}
          >
            {loading ? "იგზავნება..." : "SMS-ის გაგზავნა"}
          </button>
        </>
      ) : (
        <>
          <input
            type="text"
            placeholder="შეიყვანე კოდი"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="border p-2 rounded w-64 text-center"
          />
          <button
            onClick={verifyCode}
            disabled={loading}
            className={`${
              loading ? "bg-gray-400" : "bg-green-500 hover:bg-green-600"
            } text-white px-4 py-2 rounded transition`}
          >
            {loading ? "ამოწმებს..." : "დადასტურება"}
          </button>
        </>
      )}
    </div>
  );
}
