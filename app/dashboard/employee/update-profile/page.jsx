"use client";

import { useState, useEffect } from "react";
import Head from "next/head";
import { MdOutlineEdit, MdSave, MdCancel } from "react-icons/md";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const LoadingSpinner = ({ size = 4 }) => (
  <div
    className={`h-${size} w-${size} border-2 border-gray-400 border-t-2 border-t-primary-blue rounded-full animate-spin`}
  ></div>
);

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};


const formatDobForInput = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
 
  if (isNaN(date)) return '';
  return date.toISOString().split('T')[0];
};


export default function MyProfilePage() {
  const [profileData, setProfileData] = useState(null); 
  const [originalData, setOriginalData] = useState(null); 
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch("/api/employees/profile", { credentials: 'include' }); 

      if (!response.ok) {
        const errorText = await response.text();
        console.error("API Error Status:", response.status);
        console.error("Raw API Response:", errorText);
        throw new Error(`Failed to fetch profile data. Status: ${response.status}`);
      }

      const data = await response.json();

      const flatData = {
        id: data.id,
        email: data.email,
        firstName: data.profile?.firstName || '',
        lastName: data.profile?.lastName || '',
        phoneNumber: data.profile?.phoneNumber || '',
        address: data.profile?.address || '',
        city: data.profile?.city || '',
        country: data.profile?.country || '',
        pastExperience: data.profile?.pastExperience || '',
        dob: data.profile?.dob || null,
        gender: data.profile?.gender || '',
        emergencyContact: data.profile?.emergencyContact || '',
        emergencyRelation: data.profile?.emergencyRelation || '',
        jobTitle: data.profile?.jobTitle || 'N/A',
        department: data.profile?.department?.name || 'N/A',
        startDate: data.profile?.hireDate || null,
      };
      
      setProfileData(flatData);
      setOriginalData(flatData);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setProfileData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const body = {
        user: { email: profileData.email, },
        profile: {
          firstName: profileData.firstName,
          lastName: profileData.lastName,
          phoneNumber: profileData.phoneNumber,
          address: profileData.address,
          city: profileData.city,
          country: profileData.country,
          pastExperience: profileData.pastExperience,
          dob: profileData.dob,
          gender: profileData.gender,
          emergencyContact: profileData.emergencyContact,
          emergencyRelation: profileData.emergencyRelation, 
        },
      };
      
      const response = await fetch("/api/employees/profile", {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          credentials: 'include'
      });
    
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update profile.");
      }
    
      alert("Profile updated successfully!");
      setIsEditing(false);
      fetchData(); 
    } catch (err) {
      console.error("Save error:", err);
      alert(`Error saving profile: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setProfileData(originalData); 
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3">
          <LoadingSpinner size={8} />
          <h1 className="text-2xl font-bold">Loading Profile...</h1>
        </div>
      </div>
    );
  }

  if (error || !profileData) {
    return (
      <div className="min-h-screen p-6 bg-background text-red-500">
        <h1 className="text-2xl font-bold mb-4">Error Loading Profile</h1>
        <p>Could not load employee data: {error}</p>
        <Button onClick={fetchData} className="mt-4">Try Again</Button>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>My Profile</title>
      </Head>
      <div className="min-h-screen bg-background p-6">

        <div className="pt-4 pb-2 border-b border-border">
          <div className="flex flex-col py-5 text-center lg:flex-row lg:justify-between  lg:items-center lg:text-left">
            <h1 className="text-4xl font-bold">My Profile</h1>
            <div className="mt-4 lg:mt-0">
              {isEditing ? (
                <div className="flex space-x-2 justify-center lg:justify-end">
                  <Button onClick={handleSave} disabled={isSaving}>
                    {isSaving ? (
                      <LoadingSpinner className="mr-2" />
                    ) : (
                      <MdSave className="mr-2" />
                    )}
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                  <Button variant="outline" onClick={handleCancel} disabled={isSaving}>
                    <MdCancel className="mr-2" /> Cancel
                  </Button>
                </div>
              ) : (
                <Button onClick={() => setIsEditing(true)} disabled={isSaving}>
                  <MdOutlineEdit className="mr-2" /> Edit Profile
                </Button>
              )}
            </div>
          </div>
        </div>

        <Card className="shadow-lg mt-6">
          <CardContent className="space-y-6 p-6">
            
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b border-border pb-2">Personal & Contact Information</h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" name="firstName" value={profileData.firstName} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" name="lastName" value={profileData.lastName} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" value={profileData.email} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone</Label>
                  <Input id="phoneNumber" name="phoneNumber" value={profileData.phoneNumber} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" name="city" value={profileData.city} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" name="country" value={profileData.country} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dob">Date of Birth</Label>
                  <Input 
                    id="dob" 
                    name="dob" 
                    type="date"
                    value={formatDobForInput(profileData.dob)} 
                    onChange={handleChange} 
                    readOnly={!isEditing || isSaving} 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Input id="gender" name="gender" value={profileData.gender} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>

                <div className="space-y-2 md:col-span-2 lg:col-span-3">
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" name="address" value={profileData.address} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
              </div>
            </div>

           
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b border-border pb-2">Emergency Contact</h2>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="emergencyContact">Emergency Contact</Label>
                  <Input id="emergencyContact" name="emergencyContact" value={profileData.emergencyContact} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyRelation">Relationship</Label>
                  <Input id="emergencyRelation" name="emergencyRelation" value={profileData.emergencyRelation} onChange={handleChange} readOnly={!isEditing || isSaving} />
                </div>
              </div>
            </div>

         
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b border-border pb-2">Job Information (Read-Only)</h2>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="jobTitle">Job Title</Label>
                  <Input id="jobTitle" name="jobTitle" value={profileData.jobTitle} readOnly />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input id="department" name="department" value={profileData.department} readOnly />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input id="startDate" name="startDate" value={formatDate(profileData.startDate)} readOnly />
                </div>
              </div>
            </div>

           
            <div>
              <h2 className="text-2xl font-semibold mb-4 border-b border-border pb-2">Past Experience</h2>
              <div className="space-y-2">
                <Textarea
                  id="pastExperience"
                  name="pastExperience"
                  value={profileData.pastExperience}
                  onChange={handleChange}
                  readOnly={!isEditing || isSaving}
                  rows={6}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}