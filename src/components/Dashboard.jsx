import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Dashboard = ({ user, setUser }) => {
  const [teams, setTeams] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTask, setNewTask] = useState({ title: '', description: '', team_id: '', assignee_id: '' });
  const [filterTeam, setFilterTeam] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [addMemberUsername, setAddMemberUsername] = useState('');
  const [selectedTeamForMember, setSelectedTeamForMember] = useState('');
  const navigate = useNavigate();

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [teamsRes, tasksRes, usersRes] = await Promise.all([
          axios.get('http://localhost:3000/teams', { withCredentials: true }),
          axios.get('http://localhost:3000/tasks', { withCredentials: true }),
          axios.get('http://localhost:3000/users', { withCredentials: true })
        ]);
        setTeams(teamsRes.data);
        setTasks(tasksRes.data);
        setUsers(usersRes.data);
      } catch (err) {
        console.error(err);
        navigate('/');
      }
    };
    fetchData();
  }, [navigate]);

  // Logout
  const handleLogout = async () => {
    await axios.get('http://localhost:3000/auth/logout', { withCredentials: true });
    setUser(null);
    navigate('/');
  };

  // Create team
  const createTeam = async () => {
    if (newTeamName.trim().length < 3) return alert('Team name must be at least 3 characters');
    try {
      const res = await axios.post('http://localhost:3000/teams', { name: newTeamName }, { withCredentials: true });
      setTeams([...teams, res.data]);
      setNewTeamName('');
    } catch (err) {
      alert('Error creating team');
    }
  };

  // Delete team
  const deleteTeam = async (id) => {
    try {
      await axios.delete(`http://localhost:3000/teams/${id}`, { withCredentials: true });
      setTeams(teams.filter(t => t.id !== id));
    } catch (err) {
      alert('Error deleting team');
    }
  };

  // Create or update task
  const createOrUpdateTask = async () => {
    if (!newTask.title || !newTask.description || !newTask.team_id || !newTask.assignee_id) {
      return alert('All task fields are required');
    }

    try {
      let res;
      const payload = { 
        ...newTask, 
        team_id: Number(newTask.team_id), 
        assignee_id: Number(newTask.assignee_id) 
      };

      if (editingTask) {
        res = await axios.put(`http://localhost:3000/tasks/${editingTask.id}`, payload, { withCredentials: true });
      } else {
        res = await axios.post('http://localhost:3000/tasks', payload, { withCredentials: true });
      }

      const updatedTasks = editingTask 
        ? tasks.map(t => t.id === res.data.id ? res.data : t)
        : [...tasks, res.data];

      setTasks(updatedTasks);
      setShowTaskModal(false);
      setNewTask({ title: '', description: '', team_id: '', assignee_id: '' });
      setEditingTask(null);
    } catch (err) {
      console.error(err);
      alert('Error saving task');
    }
  };

  // Edit task
  const editTask = (task) => {
    setNewTask({ title: task.title, description: task.description, team_id: task.team_id, assignee_id: task.assignee_id });
    setEditingTask(task);
    setShowTaskModal(true);
  };

  // Delete task
  const deleteTask = async (id) => {
    try {
      await axios.delete(`http://localhost:3000/tasks/${id}`, { withCredentials: true });
      setTasks(tasks.filter(t => t.id !== id));
    } catch (err) {
      alert('Error deleting task');
    }
  };

  // Add member
 const addMember = async () => {
  if (!addMemberUsername || !selectedTeamForMember) 
    return alert('Select team and enter username');

  try {
    console.log('Adding member', addMemberUsername, 'to team', selectedTeamForMember);
    await axios.post(
      `http://localhost:3000/teams/${selectedTeamForMember}/members`,
      { username: addMemberUsername },
      { withCredentials: true }
    );
    alert('Member added');
    setAddMemberUsername('');
  } catch (err) {
    console.error(err.response?.data || err);
    alert('Error adding member');
  }
};


  // Filter tasks
  const filterTasks = async () => {
    try {
      const params = {};
      if (filterTeam) params.teamId = filterTeam;
      if (filterAssignee) params.assigneeId = filterAssignee;
      const res = await axios.get('http://localhost:3000/tasks', { params, withCredentials: true });
      setTasks(res.data);
    } catch (err) {
      alert('Error filtering tasks');
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between">
        <h1 className="text-3xl">Dashboard - {user?.username}</h1>
        <button onClick={handleLogout} className="bg-red-500 text-white p-2">Logout</button>
      </div>

      {/* Teams Section */}
      <div className="mt-8">
        <h2 className="text-2xl">Teams</h2>
        <input type="text" placeholder="New Team Name" value={newTeamName} onChange={e => setNewTeamName(e.target.value)} className="border p-2 mr-2" />
        <button onClick={createTeam} className="bg-blue-500 text-white p-2">Create Team</button>
        <ul className="mt-4">
          {teams.map(team => (
            <li key={team.id} className="flex justify-between border-b py-2">
              {team.name}
              <button onClick={() => deleteTeam(team.id)} className="bg-red-500 text-white p-1 ml-2">Delete</button>
            </li>
          ))}
        </ul>
      </div>

      {/* Add Member Section */}
      <div className="mt-8">
        <h2 className="text-2xl">Add Member to Team</h2>
        <select onChange={e => setSelectedTeamForMember(e.target.value)} className="border p-2 mr-2">
          <option value="">Select Team</option>
          {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
        </select>
        <input type="text" placeholder="Username" value={addMemberUsername} onChange={e => setAddMemberUsername(e.target.value)} className="border p-2 mr-2" />
        <button onClick={addMember} className="bg-green-500 text-white p-2">Add Member</button>
      </div>

      {/* Tasks Section */}
      <div className="mt-8">
        <h2 className="text-2xl">Tasks</h2>
        <button onClick={() => setShowTaskModal(true)} className="bg-blue-500 text-white p-2 mb-4">Create Task</button>
        <div className="mb-4">
          <select onChange={e => setFilterTeam(e.target.value)} className="border p-2 mr-2">
            <option value="">Filter by Team</option>
            {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
          </select>
          <select onChange={e => setFilterAssignee(e.target.value)} className="border p-2 mr-2">
            <option value="">Filter by Assignee</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
          </select>
          <button onClick={filterTasks} className="bg-blue-500 text-white p-2">Apply Filter</button>
        </div>
        <ul>
          {tasks.map(task => (
            <li key={task.id} className="flex justify-between border-b py-2">
              <div>
                <p><strong>{task.title}</strong> - {task.description}</p>
                <p>Status: {task.status} | Team ID: {task.team_id} | Assignee ID: {task.assignee_id}</p>
              </div>
              <div>
                <button onClick={() => editTask(task)} className="bg-yellow-500 text-white p-1 mr-2">Edit</button>
                <button onClick={() => deleteTask(task.id)} className="bg-red-500 text-white p-1">Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-gray-800 bg-opacity-50 flex items-center justify-center">
          <div className="bg-white p-8 rounded w-96">
            <h2 className="text-2xl mb-4">{editingTask ? 'Update Task' : 'Create Task'}</h2>
            <input type="text" placeholder="Title" value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} className="border p-2 mb-2 w-full" />
            <input type="text" placeholder="Description" value={newTask.description} onChange={e => setNewTask({...newTask, description: e.target.value})} className="border p-2 mb-2 w-full" />
            <select value={newTask.team_id} onChange={e => setNewTask({...newTask, team_id: Number(e.target.value)})} className="border p-2 mb-2 w-full">
              <option value="">Select Team</option>
              {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
            </select>
            <select value={newTask.assignee_id} onChange={e => setNewTask({...newTask, assignee_id: Number(e.target.value)})} className="border p-2 mb-2 w-full">
              <option value="">Select Assignee</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
            </select>
            <div className="flex justify-end">
              <button onClick={createOrUpdateTask} className="bg-blue-500 text-white p-2 mr-2">Save</button>
              <button onClick={() => setShowTaskModal(false)} className="bg-gray-500 text-white p-2">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
