import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

interface User {
  id?: number;
  name: string;
  email: string;
  cpf: string;
}

@Component({
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.css']
})
export class UserComponent implements OnInit {
  users: User[] = [];
  userForm: FormGroup;
  selectedUser: User | null = null;
  apiUrl = '/users';
  searchQuery: string = '';
  filteredUsers: User[] = [];

  constructor(
    private http: HttpClient,
    private fb: FormBuilder
  ) {
    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      cpf: ['', [Validators.required, Validators.pattern('^[0-9]{11}$')]]
    });
  }

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers(): void {
    console.log('Tentando carregar usuários de:', this.apiUrl);
    this.http.get<User[]>(this.apiUrl).subscribe({
      next: (response) => {
        console.log('Usuários carregados com sucesso:', response);
        this.users = response;
        this.filterUsers();
      },
      error: (error) => {
        console.error('Erro ao carregar usuários:', error);
        
        // Tratamento específico dos erros do backend
        if (error.status === 404) {
          alert('Nenhum usuário encontrado');
        } else if (error.status === 500) {
          alert('Erro interno do servidor');
        } else {
          const errorMessage = error.error?.message || error.error?.errors?.[0]?.msg || 'Erro ao carregar usuários';
          alert(errorMessage);
        }
      }
    });
  }

  filterUsers(): void {
    const query = this.searchQuery.toLowerCase();
    this.filteredUsers = this.users.filter(user =>
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.cpf.toLowerCase().includes(query)
    );
  }

  onSubmit(): void {
    if (this.userForm.valid) {
      const userData = this.userForm.value;
      
      if (this.selectedUser) {
        // Update - Usando CPF como identificador
        this.http.put<User>(`${this.apiUrl}/cpf/${userData.cpf}`, {
          name: userData.name,
          email: userData.email
        }).subscribe({
          next: (response) => {
            const index = this.users.findIndex(u => u.cpf === userData.cpf);
            if (index !== -1) {
              this.users[index] = response;
              this.userForm.reset();
              this.selectedUser = null;
              this.filterUsers();
              alert('Usuário atualizado com sucesso!');
            }
          },
          error: (error) => {
            console.error('Erro ao atualizar usuário:', error);
            
            // Tratamento específico dos erros do backend
            if (error.status === 404) {
              alert('Usuário não encontrado');
            } else if (error.status === 400) {
              const errors = error.error?.errors || [];
              const messages = errors.map((e: any) => e.msg).join('\n');
              alert(messages || 'Erro ao atualizar usuário');
            } else if (error.status === 500) {
              alert('Erro interno do servidor');
            } else {
              alert('Erro ao atualizar usuário');
            }
          }
        });
      } else {
        // Create
        this.http.post<User>(this.apiUrl, userData).subscribe({
          next: (response) => {
            this.users.push(response);
            this.userForm.reset();
            this.filterUsers();
            alert('Usuário criado com sucesso!');
          },
          error: (error) => {
            console.error('Erro ao criar usuário:', error);
            
            // Tratamento específico dos erros do backend
            if (error.status === 400) {
              const errors = error.error?.errors || [];
              const messages = errors.map((e: any) => e.msg).join('\n');
              alert(messages || 'Erro ao criar usuário');
            } else if (error.status === 500) {
              alert('Erro interno do servidor');
            } else {
              alert('Erro ao criar usuário');
            }
          }
        });
      }
    }
  }

  deleteUser(user: User): void {
    if (confirm('Tem certeza que deseja excluir este usuário?')) {
      this.http.delete(`${this.apiUrl}/cpf/${user.cpf}`).subscribe({
        next: () => {
          const index = this.users.findIndex(u => u.cpf === user.cpf);
          if (index !== -1) {
            this.users.splice(index, 1);
            this.filterUsers();
            alert('Usuário excluído com sucesso!');
          }
        },
        error: (error) => {
          console.error('Erro ao excluir usuário:', error);
          
          // Tratamento específico dos erros do backend
          if (error.status === 404) {
            alert('Usuário não encontrado');
          } else if (error.status === 500) {
            alert('Erro interno do servidor');
          } else {
            alert('Erro ao excluir usuário');
          }
        }
      });
    }
  }

  editUser(user: User): void {
    this.selectedUser = user;
    this.userForm.patchValue({
      name: user.name,
      email: user.email,
      cpf: user.cpf
    });
  }

  onSearchChange(): void {
    this.filterUsers();
  }
}
