/**
 * Official Waghamba Ashram School Student Registry (Classes 1 to 10)
 * Pre-loaded student records cleared; students are managed via Firestore / registration.
 */

export interface SchoolStudent {
  id: string;
  rollNo: string;
  serialNumber: string;
  std: string;
  name: string;
  nameMarathi: string;
  studentName: string;
  motherName: string;
  fatherName: string;
  surname: string;
  gender: 'Male' | 'Female';
  dob: string;
  age: number;
  apaarId?: string;
  saralId?: string;
  penNumber?: string;
  bloodGroup: string;
  village: string;
  taluka: string;
  district: string;
  pincode: string;
  address: string;
  parentName: string;
  mobileNumber: string;
  parentMobile1?: string;
  schoolId: string;
  schoolName: string;
  category: 'student' | 'athlete';
  sports: string[];
  history: 'Yes' | 'No';
  height: string;
  weight: string;
  bmi: string;
}

export const WAGHAMBA_STUDENTS_DATA: SchoolStudent[] = [];
