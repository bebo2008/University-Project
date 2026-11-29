  const API = "http://localhost:3000/students"; 
  const errorBox = document.getElementById("error");
  async function findUser(email, password) {
    const url = `${API}?email=${(email)}&password=${(password)}`;
    const response = await fetch(url);
    const users = await response.json();
    return users[0];           
  }

  document.getElementById("loginForm").addEventListener("submit", async (x) => {
    x.preventDefault();
    errorBox.textContent = "";

    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    try {
      const user = await findUser(email, password);
      if (!user) {
        errorBox.textContent = "Wrong email or password.";
        return;
      }
      sessionStorage.setItem("studentId", user.id);   
      location.href = "studentDashboard.html";              
    } catch (error) {
  console.log(error);
  errorBox.textContent = "Can't reach the server";
}
  });
