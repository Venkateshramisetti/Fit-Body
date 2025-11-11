import React, { useState, useEffect } from 'react';
import './DatabaseViewer.css';

const DatabaseViewer = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        // Function to fetch users from the database
        const fetchUsers = async () => {
            try {
                setLoading(true);
                // In a real application, you would have an API endpoint to fetch users
                // For now, we'll just simulate some mock data
                // const res = await axios.get('/api/users');
                // setUsers(res.data);
                
                // Mock data for demonstration
                setUsers([
                    { id: 1, name: 'John Doe', email: 'john@example.com', createdAt: '2023-01-15' },
                    { id: 2, name: 'Jane Smith', email: 'jane@example.com', createdAt: '2023-01-16' },
                    { id: 3, name: 'Mike Johnson', email: 'mike@example.com', createdAt: '2023-01-17' }
                ]);
            } catch (err) {
                setError('Failed to fetch users');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, []);

    if (loading) {
        return <div className="database-viewer">Loading...</div>;
    }

    if (error) {
        return <div className="database-viewer error">{error}</div>;
    }

    return (
        <div className="database-viewer">
            <h2>Database Viewer</h2>
            <div className="database-table-container">
                <table className="database-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Created At</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id}>
                                <td>{user.id}</td>
                                <td>{user.name}</td>
                                <td>{user.email}</td>
                                <td>{user.createdAt}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="database-note">Note: This is a demonstration of the database viewer. In a production application, you would connect to your actual API endpoints.</p>
        </div>
    );
};

export default DatabaseViewer;