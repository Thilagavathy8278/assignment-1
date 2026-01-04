import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FileText, BarChart3, Users, CheckCircle } from 'lucide-react';

const Landing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  React.useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-white">
      <div className="gradient-mesh min-h-screen">
        <nav className="px-6 py-4 flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            <FileText className="w-8 h-8 text-indigo-600" />
            <span className="text-2xl font-bold text-slate-900">SurveyFlow</span>
          </div>
          <button
            data-testid="nav-login-btn"
            onClick={() => navigate('/login')}
            className="h-10 px-6 py-2 rounded-lg font-medium transition-all active:scale-95 bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm hover:shadow-md"
          >
            Login
          </button>
        </nav>

        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="text-center space-y-8 animate-fade-in">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900">
              Create surveys that get
              <span className="text-indigo-600"> real insights</span>
            </h1>
            <p className="text-lg leading-relaxed text-slate-600 max-w-2xl mx-auto">
              Build beautiful surveys, collect responses, and visualize data with powerful analytics. Perfect for businesses, educators, and researchers.
            </p>
            <div className="flex gap-4 justify-center">
              <button
                data-testid="get-started-btn"
                onClick={() => navigate('/login?mode=register')}
                className="h-12 px-8 py-2 rounded-lg font-medium transition-all active:scale-95 bg-indigo-600 text-white hover:bg-indigo-700 shadow-md hover:shadow-lg"
              >
                Get Started Free
              </button>
              <button
                onClick={() => navigate('/login')}
                className="h-12 px-8 py-2 rounded-lg font-medium transition-all active:scale-95 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-sm"
              >
                Sign In
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20">
            <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6 hover:shadow-md transition-shadow duration-200">
              <FileText className="w-12 h-12 text-indigo-600 mb-4" />
              <h3 className="text-2xl font-semibold text-slate-900 mb-2">Easy Survey Builder</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Create surveys with multiple choice and short answer questions in minutes.
              </p>
            </div>

            <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6 hover:shadow-md transition-shadow duration-200">
              <Users className="w-12 h-12 text-indigo-600 mb-4" />
              <h3 className="text-2xl font-semibold text-slate-900 mb-2">Collect Responses</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Share your survey link and start collecting responses instantly.
              </p>
            </div>

            <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-6 hover:shadow-md transition-shadow duration-200">
              <BarChart3 className="w-12 h-12 text-indigo-600 mb-4" />
              <h3 className="text-2xl font-semibold text-slate-900 mb-2">Analyze Results</h3>
              <p className="text-base leading-relaxed text-slate-600">
                Visualize your data with beautiful charts and detailed analytics.
              </p>
            </div>
          </div>

          <div className="mt-20 bg-white border border-slate-100 shadow-sm rounded-xl p-12">
            <h2 className="text-3xl font-semibold text-center mb-8 text-slate-900">Why Choose SurveyFlow?</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {[
                'Intuitive drag-and-drop interface',
                'Real-time response tracking',
                'Beautiful data visualizations',
                'Export results to CSV',
                'Unlimited surveys and responses',
                'Mobile-friendly design'
              ].map((feature, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                  <span className="text-base leading-relaxed text-slate-600">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;