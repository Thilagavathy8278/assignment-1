import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Plus, FileText, BarChart3, Trash2, Edit, ExternalLink, Copy, LogOut } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout, getAuthHeader } = useAuth();
  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, totalResponses: 0, active: 0 });

  useEffect(() => {
    fetchSurveys();
  }, []);

  const fetchSurveys = async () => {
    try {
      const response = await axios.get(`${API}/surveys`, {
        headers: getAuthHeader()
      });
      const surveyData = response.data;
      setSurveys(surveyData);
      
      const totalResponses = surveyData.reduce((sum, s) => sum + s.response_count, 0);
      const activeSurveys = surveyData.filter(s => s.status === 'active').length;
      
      setStats({
        total: surveyData.length,
        totalResponses,
        active: activeSurveys
      });
    } catch (error) {
      toast.error('Failed to load surveys');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (surveyId) => {
    if (!window.confirm('Are you sure you want to delete this survey?')) return;

    try {
      await axios.delete(`${API}/surveys/${surveyId}`, {
        headers: getAuthHeader()
      });
      toast.success('Survey deleted successfully');
      fetchSurveys();
    } catch (error) {
      toast.error('Failed to delete survey');
    }
  };

  const copyLink = (surveyId) => {
    const link = `${window.location.origin}/s/${surveyId}`;
    navigator.clipboard.writeText(link);
    toast.success('Survey link copied!');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <FileText className="w-8 h-8 text-indigo-600" />
            <span className="text-2xl font-bold text-slate-900">SurveyFlow</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-600">{user?.name}</span>
            <button
              data-testid="logout-btn"
              onClick={handleLogout}
              className="flex items-center gap-2 h-10 px-4 py-2 rounded-lg font-medium transition-all hover:bg-slate-100 text-slate-600 hover:text-slate-900"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900">Dashboard</h1>
            <p className="mt-2 text-base leading-relaxed text-slate-600">Manage your surveys and view analytics</p>
          </div>
          <button
            data-testid="create-survey-btn"
            onClick={() => navigate('/surveys/create')}
            className="flex items-center gap-2 h-10 px-6 py-2 rounded-lg font-medium transition-all active:scale-95 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm hover:shadow-md"
          >
            <Plus className="w-5 h-5" />
            Create Survey
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Surveys</p>
                <p className="text-3xl font-semibold text-slate-900 mt-2">{stats.total}</p>
              </div>
              <FileText className="w-12 h-12 text-indigo-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Responses</p>
                <p className="text-3xl font-semibold text-slate-900 mt-2">{stats.totalResponses}</p>
              </div>
              <BarChart3 className="w-12 h-12 text-green-600 opacity-20" />
            </div>
          </div>

          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Active Surveys</p>
                <p className="text-3xl font-semibold text-slate-900 mt-2">{stats.active}</p>
              </div>
              <div className="w-12 h-12 flex items-center justify-center">
                <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-semibold text-slate-900 mb-4">Your Surveys</h2>
          {surveys.length === 0 ? (
            <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-12 text-center">
              <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">No surveys yet</h3>
              <p className="text-base text-slate-600 mb-6">Create your first survey to get started</p>
              <button
                data-testid="empty-create-survey-btn"
                onClick={() => navigate('/surveys/create')}
                className="inline-flex items-center gap-2 h-10 px-6 py-2 rounded-lg font-medium transition-all active:scale-95 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm hover:shadow-md"
              >
                <Plus className="w-5 h-5" />
                Create Survey
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {surveys.map((survey) => (
                <div
                  key={survey.id}
                  className="bg-white border border-slate-100 shadow-sm rounded-xl p-6 hover:shadow-md transition-all duration-200 survey-card"
                  data-testid={`survey-card-${survey.id}`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-xl font-semibold text-slate-900 line-clamp-1">{survey.title}</h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      survey.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {survey.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mb-4 line-clamp-2">{survey.description}</p>
                  
                  <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                    <span>{survey.questions.length} questions</span>
                    <span>•</span>
                    <span>{survey.response_count} responses</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      data-testid={`view-results-btn-${survey.id}`}
                      onClick={() => navigate(`/surveys/${survey.id}/results`)}
                      className="flex-1 flex items-center justify-center gap-2 h-9 px-3 rounded-lg font-medium transition-all bg-indigo-600 text-white hover:bg-indigo-700 text-sm"
                    >
                      <BarChart3 className="w-4 h-4" />
                      Results
                    </button>
                    <button
                      data-testid={`edit-survey-btn-${survey.id}`}
                      onClick={() => navigate(`/surveys/${survey.id}/edit`)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg transition-all hover:bg-slate-100 text-slate-600"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      data-testid={`copy-link-btn-${survey.id}`}
                      onClick={() => copyLink(survey.id)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg transition-all hover:bg-slate-100 text-slate-600"
                      title="Copy link"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      data-testid={`delete-survey-btn-${survey.id}`}
                      onClick={() => handleDelete(survey.id)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg transition-all hover:bg-red-50 text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;