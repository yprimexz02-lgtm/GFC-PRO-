# Contribuindo para GFC Pro Driver

Obrigado por considerar contribuir para o projeto! Este documento fornece diretrizes para contribuições.

**Nota**: Este é um projeto de portfólio pessoal desenvolvido por Gabriel. Contribuições são bem-vindas, mas o projeto é mantido principalmente como demonstração de habilidades técnicas.

## 🤝 Como Contribuir

### Reportando Bugs

Se você encontrou um bug, por favor abra uma issue incluindo:

- Descrição clara do problema
- Passos para reproduzir
- Comportamento esperado vs. comportamento atual
- Screenshots (se aplicável)
- Informações do ambiente (OS, Browser, Node version, etc.)

### Sugerindo Melhorias

Para sugerir novas funcionalidades:

1. Verifique se já não existe uma issue similar
2. Abra uma nova issue com a tag `enhancement`
3. Descreva claramente a funcionalidade e seu caso de uso
4. Explique por que seria útil para motoristas de aplicativo

### Pull Requests

1. **Fork o repositório**
2. **Crie uma branch** a partir de `main`:
   ```bash
   git checkout -b feature/minha-feature
   ```

3. **Faça suas alterações** seguindo os padrões do projeto

4. **Adicione testes** para novas funcionalidades

5. **Execute os testes**:
   ```bash
   npm run test
   ```

6. **Commit suas mudanças**:
   ```bash
   git commit -m "feat: adiciona nova funcionalidade X"
   ```

7. **Push para sua branch**:
   ```bash
   git push origin feature/minha-feature
   ```

8. **Abra um Pull Request** com descrição detalhada

## 📝 Padrões de Código

### TypeScript/React

- Use TypeScript para todo código novo
- Siga as convenções do ESLint
- Componentes funcionais com hooks
- Props tipadas com interfaces

Exemplo:
```typescript
interface DashboardProps {
  userId: string;
  onUpdate: (data: FinancialData) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ userId, onUpdate }) => {
  // Implementação...
};
```

### Python/FastAPI

- Siga a PEP 8
- Use type hints
- Docstrings no formato Google
- Validação com Pydantic

Exemplo:
```python
from pydantic import BaseModel

class PaymentRequest(BaseModel):
    """Request para criação de pagamento PIX.
    
    Attributes:
        user_id_clerk: ID do usuário no Clerk
        user_email: Email do usuário
        price: Valor do pagamento em reais
    """
    user_id_clerk: str
    user_email: str
    price: float = 12.99
```

## 🧪 Testes

### Frontend

```bash
npm run test
```

### Backend

```bash
pytest
```

## 🏷️ Convenção de Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` Nova funcionalidade
- `fix:` Correção de bug
- `docs:` Mudanças na documentação
- `style:` Formatação, ponto e vírgula, etc.
- `refactor:` Refatoração de código
- `test:` Adição ou correção de testes
- `chore:` Tarefas de manutenção

Exemplos:
```
feat: adiciona modo noturno ao dashboard
fix: corrige cálculo de lucro líquido
docs: atualiza guia de instalação
refactor: simplifica lógica do autopilot
```

## 📚 Recursos

- [Documentação React](https://react.dev/)
- [Documentação TypeScript](https://www.typescriptlang.org/docs/)
- [Documentação FastAPI](https://fastapi.tiangolo.com/)
- [Documentação Clerk](https://clerk.com/docs)
- [Documentação Mercado Pago](https://www.mercadopago.com.br/developers/pt)

## ❓ Dúvidas?

Se tiver dúvidas sobre como contribuir:

- Abra uma issue com a tag `question`
- Entre em contato via email

---

**Obrigado por contribuir! 🎉**

**Repositório**: https://github.com/yprimexz02-lgtm/gfc-pro-driver-saas-simulator
