"use client";

import { useState, useEffect } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import {
  MdOutlineCheckCircle,
  MdOutlineCancel,
  MdOutlineArrowForward,
  MdOutlineArrowBack,
} from "react-icons/md";

const staticDepartments = [
  { id: "dev-1", name: "IT" },
  { id: "eng-1", name: "Engineering" },
  { id: "mkt-1", name: "Marketing" },
  { id: "hr-1", name: "Human Resources" },
  { id: "acc-1", name: "Accounting" },
];

const staticJobTitles = [
  "IT Support Specialist",
  "Help Desk Technician",
  "Junior Software Developer",
  "Junior Web Developer",
  "IT Analyst",
  "Network Support Technician",
  "Technical Support Engineer",
  "System Administrator (Junior)",
  "QA Tester (Quality Assurance)",
  "IT Intern",
];

const RequiredLabel = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className="block text-sm">
    {children}
    <span className="text-red-500 ml-1">*</span>
  </label>
);

const FieldError = ({ field, currentError, fieldName }) => {
  if (field !== currentError?.field) return null;
  return <p className="text-red-400 text-xs mt-1">{fieldName} is required.</p>;
};

export default function EmployeeForm({
  employee,
  managers,
  onSave,
  onCancel,
  currentUserRole,
  disableRoleSelection,
  isSelfEdit = false,
}) {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    id: employee?.id || null,
    firstName: employee?.profile?.firstName || "",
    lastName: employee?.profile?.lastName || "",
    dob: employee?.profile?.dob ? new Date(employee.profile.dob) : null,
    email: employee?.email || "",
    phoneNumber: employee?.profile?.phoneNumber || "",
    address: employee?.profile?.address || "",
    city: employee?.profile?.city || "",
    country: employee?.profile?.country || "",
    emergencyContact: employee?.profile?.emergencyContact || "",
    emergencyRelation: employee?.profile?.emergencyRelation || "",
    gender: employee?.profile?.gender || "",
    role: employee?.role || "EMPLOYEE",
    jobTitle: employee?.profile?.jobTitle || "",
    departmentId: employee?.profile?.department?.id || "",
    managerId: employee?.managerId || "",
    jobType: employee?.profile?.category || "",
    contractDuration: employee?.profile?.contractDuration || "",
    hireDate: employee?.profile?.hireDate
      ? new Date(employee.profile.hireDate)
      : null,
    basicSalary: employee?.profile?.salary || "",
    allowances: employee?.profile?.allowances || "",
  });

  const [fieldError, setFieldError] = useState(null);

  const isEditing = !!employee;

  const canEditRole = currentUserRole === "ADMIN" && !disableRoleSelection;

  useEffect(() => {
    if (employee) {
      setFormData({
        id: employee.id,
        firstName: employee.profile?.firstName || "",
        lastName: employee.profile?.lastName || "",
        dob: employee.profile?.dob ? new Date(employee.profile.dob) : null,
        email: employee.email,
        phoneNumber: employee.profile?.phoneNumber || "",
        address: employee.profile?.address || "",
        city: employee.profile?.city || "",
        country: employee.profile?.country || "",
        emergencyContact: employee.profile?.emergencyContact || "",
        emergencyRelation: employee.profile?.emergencyRelation || "",
        gender: employee.profile?.gender || "",
        role: employee.role || "EMPLOYEE",
        jobTitle: employee.profile?.jobTitle || "",
        departmentId: employee.profile?.department?.id || "",
        managerId: employee.managerId || "",
        jobType: employee.profile?.category || "",
        contractDuration: employee.profile?.contractDuration || "",
        hireDate: employee.profile?.hireDate
          ? new Date(employee.profile.hireDate)
          : null,
        basicSalary: employee?.profile?.salary || "",
        allowances: employee?.profile?.allowances || "",
      });
    }
  }, [employee]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldError && fieldError.field === name) {
      setFieldError(null);
    }
  };

  const handleDateChange = (date, field) => {
    setFormData((prev) => ({ ...prev, [field]: date }));
    if (fieldError && fieldError.field === field) {
      setFieldError(null);
    }
  };

  const validateStep = (currentStep) => {
    setFieldError(null);

    let requiredFieldsMap = {};

    if (currentStep === 1) {
      requiredFieldsMap = {
        firstName: "First Name",
        lastName: "Last Name",
        gender: "Gender",
      };
      if (!isSelfEdit) {
        requiredFieldsMap.email = "Email";
      }

      const missingField = Object.keys(requiredFieldsMap).find(
        (field) => !formData[field]
      );

      if (missingField) {
        setFieldError({
          field: missingField,
          name: requiredFieldsMap[missingField],
        });
        return false;
      }
      return true;
    }

    if (currentStep === 2) {
      requiredFieldsMap = {
        jobTitle: "Job Title",
        departmentId: "Department",
        jobType: "Job Type",
      };

      const missingField = Object.keys(requiredFieldsMap).find(
        (field) => !formData[field]
      );

      if (missingField) {
        setFieldError({
          field: missingField,
          name: requiredFieldsMap[missingField],
        });
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    setFieldError(null);
    setStep(step - 1);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (step === 3) {
      if (validateStep(2)) {
        onSave(formData);
      } else {
        setStep(2);
      }
    }
  };

  const renderFormStep = () => {
    const getFieldClasses = (isDisabled, fieldName) => {
      const baseClasses = `w-full px-3 py-2 rounded-lg border text-white transition-colors`;
      const stateClasses = isDisabled
        ? "bg-gray-800 text-gray-400 cursor-not-allowed border-gray-600"
        : "bg-gray-700 border-gray-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500";

      const errorClass =
        fieldError?.field === fieldName
          ? "border-red-500 ring-1 ring-red-500"
          : "";

      return `${baseClasses} ${stateClasses} ${errorClass}`;
    };

    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold mb-2">Personal Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              <div className="md:col-span-2">
                <h4 className="font-bold text-md mb-2">Basic Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  <div>
                    <RequiredLabel htmlFor="firstName">
                      First Name
                    </RequiredLabel>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      className={getFieldClasses(false, "firstName")}
                      required
                    />
                    <FieldError
                      field="firstName"
                      currentError={fieldError}
                      fieldName="First Name"
                    />
                  </div>
                  <div>
                    <RequiredLabel htmlFor="lastName">Last Name</RequiredLabel>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      className={getFieldClasses(false, "lastName")}
                      required
                    />
                    <FieldError
                      field="lastName"
                      currentError={fieldError}
                      fieldName="Last Name"
                    />
                  </div>
                  <div>
                    <label htmlFor="dob" className="block text-sm">
                      Date of Birth
                    </label>
                    <DatePicker
                      selected={formData.dob}
                      onChange={(date) => handleDateChange(date, "dob")}
                      className={getFieldClasses(false, "dob")}
                      dateFormat="yyyy/MM/dd"
                      showYearDropdown
                      scrollableYearDropdown
                      yearDropdownItemNumber={50}
                    />
                    <FieldError
                      field="dob"
                      currentError={fieldError}
                      fieldName="Date of Birth"
                    />
                  </div>
                  <div>
                    <RequiredLabel htmlFor="gender">Gender</RequiredLabel>
                    <select
                      id="gender"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      className={getFieldClasses(false, "gender")}
                      required
                    >
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                    <FieldError
                      field="gender"
                      currentError={fieldError}
                      fieldName="Gender"
                    />
                  </div>
                </div>
              </div>
              <div className="md:col-span-2">
                <h4 className="font-bold text-md mb-2">Contact Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  <div className="md:col-span-2">
                    {isSelfEdit ? (
                      <label htmlFor="email" className="block text-sm">
                        Email
                      </label>
                    ) : (
                      <RequiredLabel htmlFor="email">Email</RequiredLabel>
                    )}
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={getFieldClasses(isSelfEdit, "email")}
                      required
                      disabled={isSelfEdit}
                    />
                    <FieldError
                      field="email"
                      currentError={fieldError}
                      fieldName="Email"
                    />
                  </div>
                  <div>
                    <label htmlFor="phoneNumber" className="block text-sm">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      id="phoneNumber"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      className={getFieldClasses(false, "phoneNumber")}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor="address" className="block text-sm">
                      Address
                    </label>
                    <input
                      type="text"
                      id="address"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      className={getFieldClasses(false, "address")}
                    />
                  </div>
                  <div>
                    <label htmlFor="city" className="block text-sm">
                      City
                    </label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      className={getFieldClasses(false, "city")}
                    />
                  </div>
                  <div>
                    <label htmlFor="country" className="block text-sm">
                      Country
                    </label>
                    <input
                      type="text"
                      id="country"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      className={getFieldClasses(false, "country")}
                    />
                  </div>
                </div>
              </div>
              <div className="md:col-span-2">
                <h4 className="font-bold text-md mb-2">Emergency & Role</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  <div>
                    <label htmlFor="emergencyContact" className="block text-sm">
                      Emergency Contact
                    </label>
                    <input
                      type="tel"
                      id="emergencyContact"
                      name="emergencyContact"
                      value={formData.emergencyContact}
                      onChange={handleChange}
                      className={getFieldClasses(false, "emergencyContact")}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="emergencyRelation"
                      className="block text-sm"
                    >
                      Relation
                    </label>
                    <input
                      type="text"
                      id="emergencyRelation"
                      name="emergencyRelation"
                      value={formData.emergencyRelation}
                      onChange={handleChange}
                      className={getFieldClasses(false, "emergencyRelation")}
                    />
                  </div>

                  {canEditRole && (
                    <div className="md:col-span-2">
                      <label htmlFor="role" className="block text-sm">
                        Role
                      </label>
                      <select
                        id="role"
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        className={getFieldClasses(false, "role")}
                        required
                      >
                        <option value="">Select Role</option>
                        <option value="EMPLOYEE">Employee</option>
                        <option value="HR">HR</option>
                        <option value="MANAGER">Manager</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    </div>
                  )}

                  {!canEditRole && (
                    <div className="md:col-span-2">
                      <p className="block text-sm">Current Role</p>
                      <p className="px-3 py-2 rounded-lg bg-gray-800 border border-gray-600 text-gray-300">
                        {formData.role || "EMPLOYEE"}
                        {isEditing
                          ? " (Cannot be changed by HR)"
                          : " (Default for new hire)"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold mb-2">Employment Details</h3>
            <div className="space-y-4">
              <div>
                <RequiredLabel htmlFor="jobTitle">Job Title</RequiredLabel>
                <select
                  id="jobTitle"
                  name="jobTitle"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  className={getFieldClasses(isSelfEdit, "jobTitle")}
                  required
                  disabled={isSelfEdit}
                >
                  <option value="">Select Job Title</option>
                  {staticJobTitles.map((title) => (
                    <option key={title} value={title}>
                      {title}
                    </option>
                  ))}
                </select>
                <FieldError
                  field="jobTitle"
                  currentError={fieldError}
                  fieldName="Job Title"
                />
              </div>
              <div>
                <RequiredLabel htmlFor="departmentId">Department</RequiredLabel>
                <select
                  id="departmentId"
                  name="departmentId"
                  value={formData.departmentId}
                  onChange={handleChange}
                  className={getFieldClasses(isSelfEdit, "departmentId")}
                  required
                  disabled={isSelfEdit}
                >
                  <option value="">Select Department</option>
                  {staticDepartments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
                <FieldError
                  field="departmentId"
                  currentError={fieldError}
                  fieldName="Department"
                />
              </div>
              {(formData.role === "EMPLOYEE" ||
                formData.role === "MANAGER" ||
                formData.role === "HR") && (
                <div>
                  <label htmlFor="managerId" className="block text-sm">
                    Manager
                  </label>
                  <select
                    id="managerId"
                    name="managerId"
                    value={formData.managerId}
                    onChange={handleChange}
                    className={getFieldClasses(isSelfEdit, "managerId")}
                    disabled={isSelfEdit}
                  >
                    <option value="">No Manager</option>
                    {managers.map((manager) => (
                      <option key={manager.id} value={manager.id}>
                        {manager.profile?.firstName} {manager.profile?.lastName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <RequiredLabel htmlFor="jobType">Job Type</RequiredLabel>
                <select
                  id="jobType"
                  name="jobType"
                  value={formData.jobType}
                  onChange={handleChange}
                  className={getFieldClasses(isSelfEdit, "jobType")}
                  required
                  disabled={isSelfEdit}
                >
                  <option value="">Select Job Type</option>
                  <option value="Full-Time">Full-Time</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Contract">Contract</option>
                </select>
                <FieldError
                  field="jobType"
                  currentError={fieldError}
                  fieldName="Job Type"
                />
              </div>
              {formData.jobType === "Contract" && (
                <div>
                  <label htmlFor="contractDuration" className="block text-sm">
                    Contract Duration
                  </label>
                  <input
                    type="text"
                    id="contractDuration"
                    name="contractDuration"
                    value={formData.contractDuration}
                    onChange={handleChange}
                    className={getFieldClasses(isSelfEdit, "contractDuration")}
                    disabled={isSelfEdit}
                  />
                </div>
              )}
              <div className="">
                <label
                  htmlFor="hireDate"
                  className="block text-sm font-medium mb-1 text-gray-200"
                >
                  Date of Joining
                </label>
                <DatePicker
                  selected={formData.hireDate}
                  onChange={(date) => handleDateChange(date, "hireDate")}
                  className={`${getFieldClasses(
                    isSelfEdit,
                    "hireDate"
                  )} text-sm`}
                  dateFormat="yyyy/MM/dd"
                  showYearDropdown
                  scrollableYearDropdown
                  yearDropdownItemNumber={220}
                  disabled={isSelfEdit}
                  calendarClassName=" !bg-gray-700 !text-gray-200"
                />
              </div>

              <div>
                <label htmlFor="basicSalary" className="block text-sm">
                  Basic Salary
                </label>
                <input
                  type="number"
                  id="basicSalary"
                  name="basicSalary"
                  value={formData.basicSalary}
                  onChange={handleChange}
                  className={`${getFieldClasses(
                    isSelfEdit,
                    "basicSalary"
                  )} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                  disabled={isSelfEdit}
                />
              </div>
              <div>
                <label htmlFor="allowances" className="block text-sm">
                  Allowances
                </label>
                <input
                  type="number"
                  id="allowances"
                  name="allowances"
                  value={formData.allowances}
                  onChange={handleChange}
                  className={`${getFieldClasses(
                    isSelfEdit,
                    "allowances"
                  )} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                  disabled={isSelfEdit}
                />
              </div>
            </div>
          </div>
        );
      case 3:
        const departmentName =
          staticDepartments.find((d) => d.id === formData.departmentId)?.name ||
          "N/A";
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold mb-4">
              Preview Employee Information
            </h3>
            <div className="bg-gray-800 p-4 rounded-lg">
              <h4 className="font-bold text-md mb-2">Personal Information</h4>
              <p>
                <strong>Name:</strong> {formData.firstName} {formData.lastName}
              </p>
              <p>
                <strong>DOB:</strong> {formData.dob?.toDateString() || "N/A"}
              </p>
              <p>
                <strong>Email:</strong> {formData.email}
              </p>
              <p>
                <strong>Gender:</strong> {formData.gender}
              </p>
              <p>
                <strong>Role:</strong> {formData.role}
              </p>
              <p>
                <strong>Phone:</strong> {formData.phoneNumber || "N/A"}
              </p>
              <p>
                <strong>Address:</strong> {formData.address}, {formData.city},{" "}
                {formData.country}
              </p>
              <p>
                <strong>Emergency Contact:</strong>{" "}
                {formData.emergencyContact || "N/A"} (
                {formData.emergencyRelation || "N/A"})
              </p>
            </div>
            <div className="bg-gray-800 p-4 rounded-lg">
              <h4 className="font-bold text-md mb-2">Employment Details</h4>
              <p>
                <strong>Job Title:</strong> {formData.jobTitle}
              </p>
              <p>
                <strong>Department:</strong> {departmentName}
              </p>
              <p>
                <strong>Job Type:</strong> {formData.jobType}
              </p>
              {formData.jobType === "Contract" && (
                <p>
                  <strong>Contract Duration:</strong>{" "}
                  {formData.contractDuration || "N/A"}
                </p>
              )}
              <p>
                <strong>Date of Joining:</strong>{" "}
                {formData.hireDate?.toDateString() || "N/A"}
              </p>
              <p>
                <strong>Basic Salary:</strong> {formData.basicSalary || "N/A"}
              </p>
              <p>
                <strong>Allowances:</strong> {formData.allowances || "N/A"}
              </p>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-bold mb-4">
        {employee ? "Edit Employee" : "Add New Employee"}
      </h2>

      {renderFormStep()}
      <div className="flex justify-between space-x-2 mt-6">
        {step > 1 && (
          <button
            type="button"
            onClick={handleBack}
            className="bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg text-white flex items-center transition-colors"
          >
            <MdOutlineArrowBack className="mr-1" /> Back
          </button>
        )}
        <div className="flex-grow flex justify-end space-x-2">
          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-white flex items-center transition-colors"
            >
              Next <MdOutlineArrowForward className="ml-1" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onCancel}
                className="bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-lg text-white flex items-center transition-colors"
              >
                <MdOutlineCancel className="mr-1" /> Cancel
              </button>
              <button
                type="submit"
                className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg text-white flex items-center transition-colors"
              >
                <MdOutlineCheckCircle className="mr-1" /> Save
              </button>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
