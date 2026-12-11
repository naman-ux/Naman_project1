let recipes = [];
let favourites = [];
let difficulty = 'All';
let savedTimer;

const recipeBox = document.getElementById('recipes');
const errorBox = document.getElementById('error');
const loading = document.getElementById('loading');

function safe(value) {
    const span = document.createElement('span');
    span.textContent = value ?? '';
    return span.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}


async function loadRecipes(query = '') {
    loading.textContent = 'Loading...';
    errorBox.hidden = true;
    recipeBox.innerHTML = '';
    recipes = [];
    try {
        let url = '/api/recipes';
        if (query !== '') url = '/api/recipes/search?q=' + encodeURIComponent(query);
        const response = await fetch(url);
        if (!response.ok) throw new Error('Could not load recipes. Check your internet and try again.');
        const data = await response.json();
        recipes = data.recipes;
        showRecipes();
    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
    } finally {
        loading.textContent = '';
    }
}

function showRecipes() {
    let list = recipes;
    if (difficulty !== 'All') {
        list = recipes.filter(recipe => recipe.difficulty === difficulty);
    }
    if (list.length === 0) {
        recipeBox.innerHTML = '<p>No recipes found.</p>';
        return;
    }
    recipeBox.innerHTML = list.map(recipe => `
        <div class="col-12 col-md-6 col-lg-4">
            <div class="card h-100">
                <img class="card-img-top recipe-img" src="${safe(recipe.image)}" alt="${safe(recipe.name)}" loading="lazy">
                <div class="card-body">
                    <h5 class="card-title">${safe(recipe.name)}</h5>
                    <p class="mb-1">Cuisine: ${safe(recipe.cuisine)}</p>
                    <p class="mb-1">Rating: ${safe(recipe.rating)} / 5</p>
                    <p class="mb-1">Total time: ${recipe.prepTimeMinutes + recipe.cookTimeMinutes} mins</p>
                    <p>Difficulty: ${safe(recipe.difficulty)}</p>
                    <button class="btn btn-primary" onclick="viewRecipe(${Number(recipe.id)})">View</button>
                    <button class="btn btn-outline-success" onclick="addFavourite(${Number(recipe.id)})">Favourite</button>
                </div>
            </div>
        </div>`).join('');
}

document.getElementById('searchForm').addEventListener('submit', function(event) {
    event.preventDefault();
    loadRecipes(document.getElementById('searchInput').value.trim());
});

document.querySelectorAll('#filters button').forEach(button => {
    button.addEventListener('click', function() {
        difficulty = button.dataset.filter;
        document.querySelectorAll('#filters button').forEach(b => {
            b.className = 'btn btn-outline-secondary';
        });
        button.className = 'btn btn-secondary';
        showRecipes();
    });
});

async function viewRecipe(id) {
    const details = document.getElementById('details');
    const content = document.getElementById('detailContent');
    details.hidden = false;
    content.textContent = 'Loading...';
    details.scrollIntoView({behavior: 'smooth'});
    details.focus({preventScroll: true});
    try {
        const response = await fetch('/api/recipes/' + id);
        if (!response.ok) throw new Error('Could not load recipe details.');
        const recipe = await response.json();
        content.innerHTML = `<h2>${safe(recipe.name)}</h2>
            <h4>Ingredients</h4><ul>${recipe.ingredients.map(item => '<li>' + safe(item) + '</li>').join('')}</ul>
            <h4>Steps</h4><ol>${recipe.instructions.map(item => '<li>' + safe(item) + '</li>').join('')}</ol>`;
    } catch (error) {
        content.textContent = error.message;
    }
}

document.getElementById('closeDetails').onclick = function() {
    document.getElementById('details').hidden = true;
};

function addFavourite(id) {
    let recipe = recipes.find(item => item.id === id);
    if (!recipe) return;
    if (favourites.some(item => item.id === id)) {
        alert('Already in favourites');
        return;
    }
    favourites.push(recipe);
    showFavourites();
    const saved = document.getElementById('saved');
    saved.hidden = false;
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => { saved.hidden = true; }, 1500);
}

function removeFavourite(id) {
    favourites = favourites.filter(item => item.id !== id);
    showFavourites();
}

function showFavourites() {
    document.getElementById('favCount').textContent = favourites.length;
    document.getElementById('navCount').textContent = favourites.length;
    const list = document.getElementById('favList');
    const average = document.getElementById('average');
    if (favourites.length === 0) {
        list.innerHTML = '<p>No favourites added yet.</p>';
        average.textContent = '';
    } else {
        let total = 0;
        for (let recipe of favourites) {
            total += recipe.rating;
        }
        average.textContent = 'Average rating: ' + (total / favourites.length).toFixed(2);
        list.innerHTML = favourites.map(recipe => `
            <div class="card card-body mb-2 d-flex flex-row flex-wrap justify-content-between align-items-center gap-2">
                <span>${safe(recipe.name)} (${safe(recipe.rating)}/5)</span>
                <button class="btn btn-danger" onclick="removeFavourite(${Number(recipe.id)})">Remove</button>
            </div>`).join('');
    }
}

document.getElementById('darkBtn').onclick = function() {
    document.body.classList.toggle('dark');
    if (document.body.classList.contains('dark')) this.textContent = 'Light mode';
    else this.textContent = 'Dark mode';
};


const suggestMsg = document.getElementById('suggestMsg');
const editActions = document.getElementById('editActions');

async function sendRecipe(method, url, data) {
    const options = {method: method};
    if (data) {
        options.headers = {'Content-Type': 'application/json'};
        options.body = JSON.stringify(data);
    }
    const response = await fetch('https://dummyjson.com' + url, options);
    const result = await response.json();
    console.log(method, response.status, result);
    if (!response.ok) throw new Error('Request failed: ' + response.status);
    return result;
}

function formData() {
    return {
        name: document.getElementById('recipeName').value.trim(),
        cuisine: document.getElementById('cuisine').value.trim(),
        ingredients: document.getElementById('ingredients').value.split(',').map(item => item.trim()).filter(Boolean)
    };
}

document.getElementById('suggestForm').onsubmit = async function(event) {
    event.preventDefault();
    suggestMsg.textContent = 'Sending...';
    try {
        await sendRecipe('POST', '/recipes/add', formData());
        suggestMsg.textContent = 'Recipe suggested! (Demo only)';
        editActions.hidden = false;
    } catch (error) {
        suggestMsg.textContent = error.message;
    }
};

document.getElementById('editBtn').onclick = async function() {
    if (!document.getElementById('suggestForm').reportValidity()) return;
    suggestMsg.textContent = 'Updating...';
    try {
        await sendRecipe('PATCH', '/recipes/1', formData());
        suggestMsg.textContent = 'Recipe updated! (Demo only)';
    } catch (error) {
        suggestMsg.textContent = error.message;
    }
};

document.getElementById('deleteBtn').onclick = async function() {
    suggestMsg.textContent = 'Deleting...';
    try {
        await sendRecipe('DELETE', '/recipes/1');
        suggestMsg.textContent = 'Recipe deleted! (Demo only)';
        editActions.hidden = true;
    } catch (error) {
        suggestMsg.textContent = error.message;
    }
};

showFavourites();
loadRecipes();
