"use client";

import { useEffect, useState } from "react";
import Head from "next/head";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const LoadingSpinner = ({ size = 6 }) => (
  <div
    className={`h-${size} w-${size} border-4 border-gray-300 border-t-4 border-t-primary rounded-full animate-spin`}
  ></div>
);

const transformSlip = (apiSlip) => {
  if (!apiSlip) return null;
  return {
    employee: {
      name:
        `${apiSlip?.user?.profile?.firstName ?? ""} ${
          apiSlip?.user?.profile?.lastName ?? ""
        }`.trim() || apiSlip?.user?.email,
      department: apiSlip?.user?.profile?.department?.name ?? "-",
      jobTitle: apiSlip?.user?.profile?.jobTitle ?? "-",
    },
    period: apiSlip.paymentPeriod,
    dateOfPayment: new Date(apiSlip.createdAt).toISOString().slice(0, 10),
    earnings: [
      { name: "Basic Salary", amount: apiSlip.basicSalary },
      { name: "House Rent Allowance (HRA)", amount: apiSlip.hra },
      { name: "Medical Allowance", amount: apiSlip.medical },
      { name: "Conveyance Allowance", amount: apiSlip.conveyance },
    ],
    deductions: [
      { name: "Provident Fund (PF)", amount: apiSlip.providentFund },
      { name: "Income Tax", amount: apiSlip.incomeTax },
    ],
  };
};

const calculateTotal = (items) => {
  return items.reduce((sum, item) => sum + item.amount, 0);
};

export default function SalarySlipPage() {
  const [salarySlip, setSalarySlip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch("/api/salary-slip");
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || "Failed to load salary slip");
        }
        const data = await res.json();
        setSalarySlip(transformSlip(data));
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalEarnings = salarySlip ? calculateTotal(salarySlip.earnings) : 0;
  const totalDeductions = salarySlip
    ? calculateTotal(salarySlip.deductions)
    : 0;
  const netSalary = totalEarnings - totalDeductions;

  return (
    <>
      <Head>
        <title>Salary Slip{salarySlip ? ` - ${salarySlip.period}` : ""}</title>
      </Head>
      <div className="min-h-screen bg-background p-6">
        <div className="flex flex-col py-5 text-center lg:flex-row lg:justify-between lg:items-center lg:text-left">
          <h1 className="text-4xl font-bold">Salary Slip</h1>
          {salarySlip && (
            <p className="text-muted-foreground mt-2 lg:mt-0">
              Statement for the period of {salarySlip.period}
            </p>
          )}
        </div>

        {loading && (
          <div className="mt-12 flex justify-center items-center flex-col gap-4">
            <LoadingSpinner size={12} />
            <p className="text-lg text-muted-foreground">
              Loading Salary Slip...
            </p>
          </div>
        )}

        {error && !loading && <div className="mt-6 text-red-500">{error}</div>}

        {!loading && !error && !salarySlip && (
          <div className="mt-6 text-center text-lg text-muted-foreground">
            No salary slip found.
          </div>
        )}

        {salarySlip && (
          <>
            <Card className="shadow-lg mt-6">
              <CardHeader>
                <CardTitle className="text-2xl font-semibold justify-center md:justify-self-start flex">
                  Employee Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">{salarySlip.employee.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Department</p>
                    <p className="font-medium">
                      {salarySlip.employee.department}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Job Title</p>
                    <p className="font-medium">
                      {salarySlip.employee.jobTitle}
                    </p>
                  </div>
                </div>
                <Separator />
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Payment Period
                    </p>
                    <p className="font-medium">{salarySlip.period}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Date of Payment
                    </p>
                    <p className="font-medium">{salarySlip.dateOfPayment}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid lg:grid-cols-2 gap-6 mt-6">
              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl justify-center flex md:justify-start font-semibold">
                    Earnings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <table className="w-full text-left">
                    <tbody>
                      {salarySlip.earnings.map((earning, index) => (
                        <tr
                          key={index}
                          className="border-b border-border last:border-b-0"
                        >
                          <td className="py-2">{earning.name}</td>
                          <td className="py-2 text-right">
                            Rs.{earning.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="py-2 font-semibold">Total Earnings</td>
                        <td className="py-2 text-right font-semibold">
                          Rs.{totalEarnings.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </CardContent>
              </Card>

              <Card className="shadow-lg">
                <CardHeader>
                  <CardTitle className="text-2xl justify-center flex md:justify-start font-semibold">
                    Deductions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <table className="w-full text-left">
                    <tbody>
                      {salarySlip.deductions.map((deduction, index) => (
                        <tr
                          key={index}
                          className="border-b border-border last:border-b-0"
                        >
                          <td className="py-2">{deduction.name}</td>
                          <td className="py-2 text-right">
                            Rs.{deduction.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="py-2 font-semibold">Total Deductions</td>
                        <td className="py-2 text-right font-semibold">
                          Rs.{totalDeductions.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-lg mt-6">
              <CardContent className="p-6 flex flex-col md:flex-row gap-5 md:gap-0 justify-between items-center bg-card-secondary rounded-lg">
                <h3 className="text-2xl font-bold">Net Salary</h3>
                <span className="text-3xl font-bold text-primary">
                  Rs.{netSalary.toLocaleString()}
                </span>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
