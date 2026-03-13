import { api } from './api';

export interface Course {
  id: string;
  name: string;
  code?: string;
  description?: string;
  semester?: string;
  department_id?: string;
  department_name?: string;
  status: 'active' | 'completed' | 'archived';
  student_count: number;
  created_at: string;
  updated_at: string;
}

export interface CourseStudent {
  id: string;
  email: string;
  name: string;
  first_name?: string;
  last_name?: string;
  major?: string;
  year_of_study?: string;
  profile_picture?: string;
  enrolled_at: string;
}

export interface ProfessorDashboardStats {
  total_courses: number;
  active_courses: number;
  total_students: number;
  badges_awarded: number;
}

export interface StudentSearchResult {
  id: string;
  email: string;
  name: string;
  first_name?: string;
  last_name?: string;
  major?: string;
  year_of_study?: string;
  profile_picture?: string;
}

const professorService = {
  async getDashboardStats(): Promise<ProfessorDashboardStats> {
    return api.get('/professor/dashboard-stats');
  },

  async getCourses(status?: string): Promise<Course[]> {
    const params = status ? { status } : undefined;
    return api.get('/professor/courses', params);
  },

  async createCourse(data: { name: string; code?: string; description?: string; semester?: string; department_id?: string }): Promise<Course> {
    return api.post('/professor/courses', data);
  },

  async updateCourse(id: string, data: Partial<Course>): Promise<Course> {
    return api.put(`/professor/courses/${id}`, data);
  },

  async deleteCourse(id: string): Promise<{ success: boolean }> {
    return api.delete(`/professor/courses/${id}`);
  },

  async getCourseStudents(courseId: string): Promise<CourseStudent[]> {
    return api.get(`/professor/courses/${courseId}/students`);
  },

  async enrollStudent(courseId: string, studentId: string): Promise<{ success: boolean; enrolled: number; skipped: number }> {
    return api.post(`/professor/courses/${courseId}/enroll`, { student_id: studentId });
  },

  async enrollStudentsBulk(courseId: string, studentIds: string[]): Promise<{ success: boolean; enrolled: number; skipped: number }> {
    return api.post(`/professor/courses/${courseId}/enroll`, { student_ids: studentIds });
  },

  async removeStudent(courseId: string, studentId: string): Promise<{ success: boolean }> {
    return api.delete(`/professor/courses/${courseId}/enroll/${studentId}`);
  },

  async searchStudents(search?: string): Promise<StudentSearchResult[]> {
    const params = search ? { search } : undefined;
    return api.get('/professor/students', params);
  },
};

export default professorService;
